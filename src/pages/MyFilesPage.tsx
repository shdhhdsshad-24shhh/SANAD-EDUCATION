import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, navigate } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Header, Footer } from '@/components/Layout';
import { EmptyState, Spinner, ErrorState } from '@/components/States';
import { extractSections, detectFileType, ACCEPTED_TYPES } from '@/lib/fileExtract';
import type { ExtractedSection } from '@/lib/fileExtract';
import { retrieve } from '@/lib/retrieval';
import type { KBSection } from '@/lib/retrieval';
import { composeAnswer, CHAT_ACTIONS, NO_CONTENT_MSG } from '@/lib/answerComposer';
import {
  Upload,
  FileText,
  Trash2,
  Bot,
  Send,
  User as UserIcon,
  BrainCircuit,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
  Backpack,
  ChevronLeft,
} from 'lucide-react';

interface StudentFileRow {
  id: string;
  title: string;
  file_path: string;
  file_type: string;
  file_size: number | null;
  status: 'processing' | 'ready' | 'failed';
  error_message: string | null;
  page_count: number;
  created_at: string;
}

interface FileSectionRow {
  id: string;
  title: string;
  content: string;
  reference: string | null;
  sort_order: number;
}

interface Msg {
  role: 'user' | 'assistant';
  text: string;
}

const MAX_MB = 25;

export default function MyFilesPage() {
  const { user, loading: authLoading } = useAuth();
  const [files, setFiles] = useState<StudentFileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<StudentFileRow | null>(null);
  const [sections, setSections] = useState<FileSectionRow[]>([]);
  const [loadingSections, setLoadingSections] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    loadFiles();
  }, [user, authLoading]);

  const loadFiles = async () => {
    const { data, error } = await supabase
      .from('student_files')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setLoadError('تعذر تحميل ملفاتك، تحقق من اتصالك ثم أعد المحاولة.');
    } else {
      setFiles(data ?? []);
      setLoadError(null);
    }
    setLoading(false);
  };

  const handleUpload = async (file: File) => {
    setUploadError(null);
    if (!detectFileType(file.name)) {
      setUploadError('صيغة غير مدعومة. الصيغ المدعومة: PDF و PowerPoint و Word');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setUploadError(`حجم الملف يتجاوز ${MAX_MB} ميجابايت`);
      return;
    }

    setUploading(true);
    setUploadStage('جارٍ رفع الملف إلى مساحة آمنة...');
    setUploadPct(5);

    const safeName = file.name.replace(/[^\u0600-\u06FF\w.\-]/g, '_');
    const path = `${user!.id}/${Date.now()}_${safeName}`;

    // 1) upload to private storage, user's own folder
    const { error: upErr } = await supabase.storage
      .from('student-uploads')
      .upload(path, file, { contentType: file.type || 'application/octet-stream' });
    if (upErr) {
      setUploadError('تعذر رفع الملف. حاول مرة أخرى.');
      setUploading(false);
      return;
    }
    setUploadPct(30);

    // 2) create DB row
    const { data: row, error: rowErr } = await supabase
      .from('student_files')
      .insert({
        title: file.name.replace(/\.(pdf|docx?|pptx?)$/i, ''),
        file_path: path,
        file_type: detectFileType(file.name)!,
        file_size: file.size,
        status: 'processing',
      })
      .select()
      .single();
    if (rowErr || !row) {
      await supabase.storage.from('student-uploads').remove([path]);
      setUploadError('تعذر إنشاء سجل الملف. حاول مرة أخرى.');
      setUploading(false);
      return;
    }

    // 3) extract text locally
    setUploadStage('جارٍ استخراج النص والمحتوى التعليمي...');
    setUploadPct(45);
    try {
      const result = await extractSections(file, (pct) =>
        setUploadPct(45 + Math.round(pct * 0.5))
      );

      if (result.sections.length === 0) {
        await supabase
          .from('student_files')
          .update({ status: 'failed', error_message: NO_CONTENT_MSG })
          .eq('id', row.id);
        await supabase.storage.from('student-uploads').remove([path]);
        setUploadError(NO_CONTENT_MSG);
        setUploading(false);
        await loadFiles();
        return;
      }

      // 4) store sections as the student's private knowledge base
      setUploadStage('جارٍ تنظيم المحتوى في مواضيع وأقسام...');
      const { error: secErr } = await supabase.from('file_sections').insert(
        result.sections.map((s: ExtractedSection, i: number) => ({
          file_id: row.id,
          title: s.title,
          content: s.content,
          reference: s.reference,
          sort_order: i,
        }))
      );
      if (secErr) throw new Error('failed to store sections');

      await supabase
        .from('student_files')
        .update({ status: 'ready', page_count: result.pageCount })
        .eq('id', row.id);

      setUploadStage('تم!');
      setUploadPct(100);
      await loadFiles();
      openFile({ ...row, status: 'ready', page_count: result.pageCount });
    } catch {
      await supabase
        .from('student_files')
        .update({
          status: 'failed',
          error_message: 'تعذر معالجة الملف. تأكد أنه غير محمي بكلمة مرور وغير تالف، ثم أعد المحاولة.',
        })
        .eq('id', row.id);
      setUploadError('تعذر معالجة الملف. تأكد أنه غير محمي بكلمة مرور وغير تالف، ثم أعد المحاولة.');
      await loadFiles();
    }
    setUploading(false);
  };

  const openFile = async (f: StudentFileRow) => {
    setActiveFile(f);
    setLoadingSections(true);
    const { data } = await supabase
      .from('file_sections')
      .select('id, title, content, reference, sort_order')
      .eq('file_id', f.id)
      .order('sort_order');
    setSections(data ?? []);
    setLoadingSections(false);
  };

  const removeFile = async (f: StudentFileRow) => {
    await supabase.storage.from('student-uploads').remove([f.file_path]);
    await supabase.from('student_files').delete().eq('id', f.id);
    if (activeFile?.id === f.id) {
      setActiveFile(null);
      setSections([]);
    }
    await loadFiles();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <Spinner />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <Header />
        <ErrorState message={loadError} onRetry={() => { setLoading(true); loadFiles(); }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <section className="bg-navy-800 py-10">
        <div className="container-app flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-400 p-2.5">
              <Backpack className="h-7 w-7 text-navy-800" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">ارفع حقيبتك وادرس مع سَند</h1>
              <p className="text-sm text-navy-200">
                ارفع محاضراتك وملفاتك، وسيصبح محتواها مصدر إجابات مساعدك الذكي.
              </p>
            </div>
          </div>
          <span className="badge gap-1.5 bg-emerald-500/15 px-4 py-2 text-emerald-300 ring-1 ring-emerald-400/30">
            <Lock className="h-3.5 w-3.5" />
            ملفاتك خاصة بك وحدك
          </span>
        </div>
      </section>

      <section className="container-app py-10">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <UploadCard
              uploading={uploading}
              uploadStage={uploadStage}
              uploadPct={uploadPct}
              uploadError={uploadError}
              onUpload={handleUpload}
            />

            <div className="card p-5">
              <h3 className="font-black text-navy-800">ملفاتي التعليمية</h3>
              {files.length === 0 ? (
                <p className="mt-3 text-sm text-navy-400">لم ترفع أي ملف بعد.</p>
              ) : (
                <div className="mt-4 space-y-2">
                  {files.map((f) => (
                    <div
                      key={f.id}
                      className={`rounded-xl border p-3 transition ${
                        activeFile?.id === f.id ? 'border-sky-400 bg-sky-50' : 'border-navy-100 hover:border-sky-300'
                      }`}
                    >
                      <button onClick={() => openFile(f)} className="flex w-full items-center gap-3 text-right">
                        <FileText className="h-5 w-5 shrink-0 text-red-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-navy-800">{f.title}</p>
                          <p className="text-[11px] text-navy-400">
                            {f.file_type.toUpperCase()}
                            {f.page_count > 0 && ` · ${f.page_count} صفحة/شريحة`}
                            {f.status === 'ready' && ' · جاهز للدراسة'}
                          </p>
                        </div>
                        {f.status === 'ready' && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                        {f.status === 'failed' && <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />}
                      </button>
                      {f.status === 'failed' && f.error_message && (
                        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-600">
                          {f.error_message}
                        </p>
                      )}
                      <div className="mt-2 flex justify-end">
                        <button
                          onClick={() => removeFile(f)}
                          className="rounded-lg p-1.5 text-navy-300 hover:bg-red-50 hover:text-red-500"
                          title="حذف الملف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            {activeFile ? (
              loadingSections ? (
                <Spinner label="جارٍ تحميل محتوى الملف..." />
              ) : sections.length === 0 ? (
                <EmptyState message="لا يوجد محتوى مستخرج لهذا الملف." />
              ) : (
                <FileChat file={activeFile} sections={sections} />
              )
            ) : (
              <div className="card flex h-full flex-col items-center justify-center p-10 text-center">
                <div className="rounded-full bg-navy-50 p-4">
                  <BrainCircuit className="h-9 w-9 text-navy-300" />
                </div>
                <h3 className="mt-4 text-lg font-black text-navy-800">اختر ملفاً لبدء الدراسة</h3>
                <p className="mt-2 max-w-sm text-sm leading-7 text-navy-500">
                  بعد اختيار ملف، سيظهر هنا مساعد سَند مبرمجاً على محتوى ملفك أنت:
                  يشرح، يلخص، ويختبرك من نصه الأصلي مع ذكر المصدر.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function UploadCard({
  uploading,
  uploadStage,
  uploadPct,
  uploadError,
  onUpload,
}: {
  uploading: boolean;
  uploadStage: string;
  uploadPct: number;
  uploadError: string | null;
  onUpload: (f: File) => void;
}) {
  return (
    <div className="card p-5">
      <h3 className="font-black text-navy-800">رفع ملف جديد</h3>
      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-navy-200 bg-navy-50/50 px-6 py-8 text-center transition hover:border-sky-400 hover:bg-sky-50">
        <Upload className={`h-8 w-8 text-sky-500 ${uploading ? 'animate-bounce' : ''}`} />
        <span className="text-sm font-semibold text-navy-700">
          {uploading ? uploadStage : 'اختر ملفاً لرفعه'}
        </span>
        <span className="text-xs text-navy-400">PDF · PowerPoint · Word — حتى {MAX_MB} ميجابايت</span>
        <input
          type="file"
          className="hidden"
          disabled={uploading}
          accept=".pdf,.pptx,.ppt,.docx,.doc"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            e.target.value = '';
          }}
        />
      </label>

      {uploading && (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-[11px] text-navy-500">
            <span>{uploadStage}</span>
            <span>{uploadPct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-navy-100">
            <div className="h-full rounded-full bg-sky-400 transition-all duration-300" style={{ width: `${uploadPct}%` }} />
          </div>
        </div>
      )}

      {uploadError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {uploadError}
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-navy-400">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        يُخزن ملفك في مساحة خاصة مرتبطة بحسابك فقط، ولا يمكن لأي طالب آخر الوصول إليه.
      </p>
    </div>
  );
}

function FileChat({
  file,
  sections,
}: {
  file: StudentFileRow;
  sections: FileSectionRow[];
}) {
  const kb: KBSection[] = useMemo(
    () =>
      sections.map((s) => ({
        id: s.id,
        title: s.title,
        content: s.content,
        reference: s.reference,
        sort_order: s.sort_order,
      })),
    [sections]
  );
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: `جاهز! قرأت ملفك «${file.title}» وفهمت ${kb.length} قسماً منه.\n\nيمكنك أن تسألني عن أي جزء، أو استخدم الأوامر الجاهزة أدناه. إجاباتي ستكون من محتوى ملفك فقط مع ذكر المصدر.`,
    },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        text: `جاهز! قرأت ملفك «${file.title}» وفهمت ${kb.length} قسماً منه.\n\nيمكنك أن تسألني عن أي جزء، أو استخدم الأوامر الجاهزة أدناه. إجاباتي ستكون من محتوى ملفك فقط مع ذكر المصدر.`,
      },
    ]);
  }, [file.id, kb.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const ask = (question: string, action: string | null) => {
    const ctx = retrieve(question || action || 'المحتوى', kb);
    const answer = composeAnswer(action, question, ctx);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: question || action || '' },
      { role: 'assistant', text: answer },
    ]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput('');
    ask(q, null);
  };

  return (
    <div className="card flex h-[44rem] flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b border-navy-100 bg-navy-800 p-4">
        <div className="rounded-xl bg-sky-400 p-2">
          <Bot className="h-5 w-5 text-navy-800" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-white">مساعد سَند — {file.title}</p>
          <p className="text-[11px] text-sky-300">
            يجيب من محتوى ملفك ({kb.length} قسماً) مع ذكر المصدر
          </p>
        </div>
        <ChevronLeft className="h-5 w-5 text-navy-300" />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                m.role === 'user' ? 'bg-navy-100' : 'bg-navy-800'
              }`}
            >
              {m.role === 'user' ? (
                <UserIcon className="h-4 w-4 text-navy-600" />
              ) : (
                <Bot className="h-5 w-5 text-sky-400" />
              )}
            </div>
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-7 ${
                m.role === 'user'
                  ? 'rounded-tr-sm bg-sky-100 text-navy-800'
                  : 'rounded-tl-sm bg-navy-50 text-navy-700'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-navy-100 bg-white p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {CHAT_ACTIONS.map((a) => (
            <button
              key={a.id}
              onClick={() => ask(a.label, a.id)}
              className="badge border border-sky-200 bg-sky-50 text-sky-700 transition hover:bg-sky-100"
            >
              {a.label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input
            className="input flex-1"
            placeholder="اسأل عن أي شيء في ملفك..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" disabled={!input.trim()} className="btn-primary px-4">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
