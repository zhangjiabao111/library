export interface User {
  id: string
  username: string
  name: string
  role: 'user' | 'admin'
  email: string
  phone: string
}

export interface Library {
  id: string
  name: string
  address: string
  description: string
  openTime: string
  closeTime: string
  floors: number
}

export interface Seat {
  id: string
  libraryId: string
  floor: number
  number: string
  type: SeatType
  status: SeatStatus
  features: string[]
}

export type SeatType = 'single' | 'double' | 'study_room' | 'computer'

export type SeatStatus = 'available' | 'reserved' | 'occupied' | 'maintenance'

export interface TimeSlot {
  id: string
  startTime: string
  endTime: string
  period: 'morning' | 'afternoon' | 'evening'
}

export interface Reservation {
  id: string
  userId: string
  seatId: string
  libraryId: string
  date: string
  timeSlotId: string
  status: ReservationStatus
  checkInTime?: string
  checkOutTime?: string
  createdAt: string
}

export type ReservationStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'expired'

export interface Favorite {
  id: string
  userId: string
  seatId: string
  createdAt: string
}

export interface StudyStats {
  userId: string
  totalHours: number
  totalDays: number
  currentStreak: number
  longestStreak: number
  monthlyData: MonthlyStat[]
}

export interface MonthlyStat {
  month: string
  hours: number
  days: number
}
