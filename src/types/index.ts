export type UserRole = 'user' | 'admin' | 'super_admin'

export type PermissionKey = 
  | 'seat:view' | 'seat:add' | 'seat:edit' | 'seat:delete' | 'seat:batch'
  | 'user:view' | 'user:add' | 'user:edit' | 'user:delete' | 'user:role'
  | 'library:view' | 'library:add' | 'library:edit' | 'library:delete'
  | 'reservation:view' | 'reservation:cancel' | 'reservation:recycle'
  | 'setting:view' | 'setting:edit' | 'setting:init' | 'setting:stats'

export interface User {
  id: string
  username: string
  name: string
  role: UserRole
  email: string
  phone: string
  permissions?: PermissionKey[]
  createdAt?: string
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

export interface SystemSettings {
  checkInTimeout: number
  autoRecycleEnabled: boolean
  maxReservationsPerUser: number
  reservationAdvanceDays: number
  workingHoursStart: string
  workingHoursEnd: string
  weekendWorkingHoursStart: string
  weekendWorkingHoursEnd: string
}

export interface StatisticsData {
  totalUsers: number
  activeUsersToday: number
  totalReservations: number
  todayReservations: number
  completedReservations: number
  cancelledReservations: number
  expiredReservations: number
  averageCheckInRate: number
  peakHours: string[]
  popularSeats: { seatId: string; seatNumber: string; reservationCount: number }[]
}

export interface RecycleTask {
  id: string
  reservationId: string
  seatId: string
  seatNumber: string
  userId: string
  userName: string
  expireTime: string
  status: 'pending' | 'recycled' | 'skipped'
}
