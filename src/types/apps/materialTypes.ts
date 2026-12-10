export type MaterialTopic = {
  id: string
  sessionId: string
  startTime: string
  endTime: string
  topic: string
  instructorName: string
  instructorId?: string | null
  description?: string | null
  status?: 'session' | 'break' | string
  materialTitle?: string | null
  fileUrl?: string | null
}

export type TrainingSession = {
  id: string
  sessionNumber: number
  sessionTitle: string
  sessionDate: string
  startTime?: string | null
  endTime?: string | null
  location?: string | null
  status: 'completed' | 'ongoing' | 'upcoming' | string
  topics: MaterialTopic[]
}

export type TrainingProgram = {
  id: string
  trainingId: string
  trainingCode: string
  trainingName: string
  trainingBatch: string
  trainerName: string
  totalSessions: number
  totalTopics: number
  updatedAt: string
  sessions: TrainingSession[]
}
