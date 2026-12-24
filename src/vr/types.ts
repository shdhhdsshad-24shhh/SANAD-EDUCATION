/* Shared contracts for SANAD virtual environments. Add a new config to src/vr/experiences and register it in src/vr/index.ts. */

export interface VRObject {
  id: string;
  name: string;
  emoji: string;
  x: number; // percent from right (RTL)
  y: number; // percent from top
  tutor: string; // tutor message when clicked
}

export interface VRLesson {
  id: string;
  title: string;
  concept: string;
  explanation: string;
}

export interface VRTask {
  id: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface VRTheme {
  scene: string; // scene background classes
  hero: string; // hero gradient classes
  chip: string; // accent chip classes
}

export interface VRActivity {
  id: string;
  title: string; // activity name, e.g. «تجهيز عقد عمل جديد»
  skill: string; // the curriculum topic this activity trains
  intro: string; // step-by-step instructions shown before starting
  steps: VRActivityStep[]; // decisions the student makes in order
  completion: string; // message shown when the activity is completed
}

export interface VRActivityStep {
  prompt: string; // the situation / decision prompt
  options: string[]; // actions the student can take
  correct: number; // index of the correct action
  feedback: string; // explanation of why the correct action is right
}

export interface VRConfig {
  slug: string;
  title: string;
  tagline: string;
  emoji: string;
  theme: VRTheme;
  intro: string;
  sceneTitle: string;
  relatedCourseTitle: string;
  relatedCourseDescription: string;
  objects: VRObject[];
  lessons: VRLesson[];
  tasks: VRTask[];
  activities: VRActivity[];
}
