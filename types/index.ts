export interface Question {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface UserProfile {
  id: string;
  username: string;
  current_level: number;
  xp: number;
  last_quiz_date: string;
}