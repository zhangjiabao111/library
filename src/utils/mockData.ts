import type { User, Library, Seat, TimeSlot, Reservation, Favorite, StudyStats } from '@/types'

export const mockUsers: User[] = [
  {
    id: 'u1',
    username: 'student1',
    name: '张三',
    role: 'user',
    email: 'zhangsan@example.com',
    phone: '13800138001',
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'u2',
    username: 'admin',
    name: '管理员',
    role: 'admin',
    email: 'admin@library.com',
    phone: '13900139001',
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'u3',
    username: 'superadmin',
    name: '超级管理员',
    role: 'super_admin',
    email: 'superadmin@library.com',
    phone: '13900139002',
    createdAt: '2026-01-01T00:00:00Z'
  }
]

export const mockLibraries: Library[] = [
  {
    id: 'lib1',
    name: '中心图书馆',
    address: '校园主干道1号',
    description: '学校主图书馆，藏书丰富，环境舒适',
    openTime: '08:00',
    closeTime: '22:00',
    floors: 5
  },
  {
    id: 'lib2',
    name: '东区分馆',
    address: '东区教学楼B座',
    description: '新建图书馆，设备先进',
    openTime: '08:30',
    closeTime: '21:30',
    floors: 3
  }
]

export const mockTimeSlots: TimeSlot[] = [
  { id: 'ts1', startTime: '08:00', endTime: '10:00', period: 'morning' },
  { id: 'ts2', startTime: '10:00', endTime: '12:00', period: 'morning' },
  { id: 'ts3', startTime: '14:00', endTime: '16:00', period: 'afternoon' },
  { id: 'ts4', startTime: '16:00', endTime: '18:00', period: 'afternoon' },
  { id: 'ts5', startTime: '19:00', endTime: '21:00', period: 'evening' },
  { id: 'ts6', startTime: '21:00', endTime: '23:00', period: 'evening' }
]

export const generateSeats = (libraryId: string, floors: number): Seat[] => {
  const seats: Seat[] = []
  const seatTypes: Seat['type'][] = ['single', 'double', 'study_room', 'computer']
  const featuresMap: Record<string, string[]> = {
    single: ['插座', '台灯'],
    double: ['插座', '台灯', '宽敞'],
    study_room: ['插座', '台灯', '独立空间', '白板'],
    computer: ['台式电脑', '插座', '网络']
  }

  for (let floor = 1; floor <= floors; floor++) {
    for (let row = 1; row <= 6; row++) {
      for (let col = 1; col <= 5; col++) {
        const typeIndex = Math.floor(Math.random() * seatTypes.length)
        const type = seatTypes[typeIndex]
        const statusIndex = Math.random()
        let status: Seat['status'] = 'available'
        if (statusIndex < 0.3) status = 'reserved'
        else if (statusIndex < 0.4) status = 'occupied'
        else if (statusIndex < 0.42) status = 'maintenance'

        seats.push({
          id: `${libraryId}-f${floor}-r${row}-c${col}`,
          libraryId,
          floor,
          number: `${floor}楼-${row}排-${col}号`,
          type,
          status,
          features: featuresMap[type]
        })
      }
    }
  }
  return seats
}

export const mockSeats: Seat[] = [
  ...generateSeats('lib1', 5),
  ...generateSeats('lib2', 3)
]

export const mockReservations: Reservation[] = [
  {
    id: 'res1',
    userId: 'u1',
    seatId: 'lib1-f1-r1-c1',
    libraryId: 'lib1',
    date: '2026-04-20',
    timeSlotId: 'ts1',
    status: 'checked_in',
    checkInTime: '08:15:00',
    createdAt: '2026-04-19T10:00:00Z'
  },
  {
    id: 'res2',
    userId: 'u1',
    seatId: 'lib1-f1-r1-c2',
    libraryId: 'lib1',
    date: '2026-04-19',
    timeSlotId: 'ts3',
    status: 'completed',
    checkInTime: '14:05:00',
    checkOutTime: '15:55:00',
    createdAt: '2026-04-18T14:00:00Z'
  }
]

export const mockFavorites: Favorite[] = [
  {
    id: 'fav1',
    userId: 'u1',
    seatId: 'lib1-f1-r1-c1',
    createdAt: '2026-04-15T10:00:00Z'
  }
]

export const mockStudyStats: StudyStats = {
  userId: 'u1',
  totalHours: 125.5,
  totalDays: 45,
  currentStreak: 7,
  longestStreak: 15,
  monthlyData: [
    { month: '2026-01', hours: 20, days: 8 },
    { month: '2026-02', hours: 25, days: 10 },
    { month: '2026-03', hours: 30, days: 12 },
    { month: '2026-04', hours: 50.5, days: 15 }
  ]
}
