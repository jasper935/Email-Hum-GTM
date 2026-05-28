export interface ContactRecord {
  email: string
  name?: string
  lastContactDate: string
  lastMeetingDate?: string
  lastEmailDate?: string
  meetingCount: number
  emailCount: number
  signalType: 'Meeting' | 'Email' | 'Both'
}
