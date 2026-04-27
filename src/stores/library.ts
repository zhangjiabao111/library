import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Library, Seat, TimeSlot, Reservation, Favorite, StudyStats, SystemSettings, StatisticsData, RecycleTask } from '@/types'
import { mockLibraries, mockSeats, mockTimeSlots, mockReservations, mockFavorites, mockStudyStats } from '@/utils/mockData'

const defaultSettings: SystemSettings = {
  checkInTimeout: 15,
  autoRecycleEnabled: true,
  maxReservationsPerUser: 3,
  reservationAdvanceDays: 7,
  workingHoursStart: '08:00',
  workingHoursEnd: '22:00',
  weekendWorkingHoursStart: '09:00',
  weekendWorkingHoursEnd: '21:00'
}

export const useLibraryStore = defineStore('library', () => {
  const libraries = ref<Library[]>(mockLibraries)
  const currentLibraryId = ref<string>(mockLibraries[0]?.id || '')
  const seats = ref<Seat[]>(mockSeats)
  const timeSlots = ref<TimeSlot[]>(mockTimeSlots)
  const reservations = ref<Reservation[]>(mockReservations)
  const favorites = ref<Favorite[]>(mockFavorites)
  const studyStats = ref<StudyStats>(mockStudyStats)
  const systemSettings = ref<SystemSettings>({ ...defaultSettings })
  const recycleTasks = ref<RecycleTask[]>([])

  const currentLibrary = computed(() => {
    return libraries.value.find(l => l.id === currentLibraryId.value)
  })

  const currentSeats = computed(() => {
    return seats.value.filter(s => s.libraryId === currentLibraryId.value)
  })

  const setCurrentLibrary = (libraryId: string) => {
    currentLibraryId.value = libraryId
  }

  const getSeatsByFloor = (floor: number) => {
    return currentSeats.value.filter(s => s.floor === floor)
  }

  const getSeatsByType = (type: Seat['type']) => {
    return currentSeats.value.filter(s => s.type === type)
  }

  const getSeatsByStatus = (status: Seat['status']) => {
    return currentSeats.value.filter(s => s.status === status)
  }

  const getAvailableSeats = (date: string, timeSlotId: string) => {
    const reservedSeatIds = reservations.value
      .filter(r => r.date === date && r.timeSlotId === timeSlotId && ['pending', 'confirmed', 'checked_in'].includes(r.status))
      .map(r => r.seatId)
    return currentSeats.value.filter(s => s.status === 'available' && !reservedSeatIds.includes(s.id))
  }

  const createReservation = (userId: string, seatId: string, date: string, timeSlotId: string) => {
    const seat = seats.value.find(s => s.id === seatId)
    if (!seat) return null

    const conflict = reservations.value.some(
      r => r.seatId === seatId && 
           r.date === date && 
           r.timeSlotId === timeSlotId &&
           ['pending', 'confirmed', 'checked_in'].includes(r.status)
    )
    if (conflict) return null

    const newReservation: Reservation = {
      id: `res-${Date.now()}`,
      userId,
      seatId,
      libraryId: seat.libraryId,
      date,
      timeSlotId,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    }
    reservations.value.push(newReservation)
    return newReservation
  }

  const cancelReservation = (reservationId: string) => {
    const reservation = reservations.value.find(r => r.id === reservationId)
    if (reservation && ['pending', 'confirmed'].includes(reservation.status)) {
      reservation.status = 'cancelled'
      return true
    }
    return false
  }

  const checkIn = (reservationId: string) => {
    const reservation = reservations.value.find(r => r.id === reservationId)
    if (reservation && reservation.status === 'confirmed') {
      reservation.status = 'checked_in'
      reservation.checkInTime = new Date().toLocaleTimeString()
      return true
    }
    return false
  }

  const checkOut = (reservationId: string) => {
    const reservation = reservations.value.find(r => r.id === reservationId)
    if (reservation && reservation.status === 'checked_in') {
      reservation.status = 'completed'
      reservation.checkOutTime = new Date().toLocaleTimeString()
      return true
    }
    return false
  }

  const getUserReservations = (userId: string) => {
    return reservations.value.filter(r => r.userId === userId).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }

  const toggleFavorite = (userId: string, seatId: string) => {
    const index = favorites.value.findIndex(f => f.userId === userId && f.seatId === seatId)
    if (index > -1) {
      favorites.value.splice(index, 1)
      return false
    } else {
      favorites.value.push({
        id: `fav-${Date.now()}`,
        userId,
        seatId,
        createdAt: new Date().toISOString()
      })
      return true
    }
  }

  const isFavorite = (userId: string, seatId: string) => {
    return favorites.value.some(f => f.userId === userId && f.seatId === seatId)
  }

  const getUserFavorites = (userId: string) => {
    return favorites.value.filter(f => f.userId === userId)
  }

  const getSeatById = (seatId: string) => {
    return seats.value.find(s => s.id === seatId)
  }

  const getTimeSlotById = (timeSlotId: string) => {
    return timeSlots.value.find(t => t.id === timeSlotId)
  }

  const getLibraryById = (libraryId: string) => {
    return libraries.value.find(l => l.id === libraryId)
  }

  const addSeat = (seat: Omit<Seat, 'id'>): Seat => {
    const newSeat: Seat = {
      id: `${seat.libraryId}-f${seat.floor}-${Date.now()}`,
      ...seat
    }
    seats.value.push(newSeat)
    return newSeat
  }

  const addSeatsBatch = (libraryId: string, floor: number, startRow: number, endRow: number, startCol: number, endCol: number, type: Seat['type'], features: string[]): Seat[] => {
    const newSeats: Seat[] = []
    const library = getLibraryById(libraryId)
    if (!library) return []

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        const newSeat: Seat = {
          id: `${libraryId}-f${floor}-r${row}-c${col}-${Date.now()}-${row}-${col}`,
          libraryId,
          floor,
          number: `${floor}楼-${row}排-${col}号`,
          type,
          status: 'available',
          features: [...features]
        }
        seats.value.push(newSeat)
        newSeats.push(newSeat)
      }
    }
    return newSeats
  }

  const updateSeat = (seatId: string, updates: Partial<Seat>): boolean => {
    const index = seats.value.findIndex(s => s.id === seatId)
    if (index > -1) {
      seats.value[index] = { ...seats.value[index], ...updates }
      return true
    }
    return false
  }

  const deleteSeat = (seatId: string): boolean => {
    const index = seats.value.findIndex(s => s.id === seatId)
    if (index > -1) {
      const reservationsToCancel = reservations.value.filter(r => 
        r.seatId === seatId && ['pending', 'confirmed'].includes(r.status)
      )
      reservationsToCancel.forEach(r => {
        r.status = 'cancelled'
      })
      seats.value.splice(index, 1)
      return true
    }
    return false
  }

  const deleteSeatsBatch = (seatIds: string[]): number => {
    let deletedCount = 0
    seatIds.forEach(seatId => {
      if (deleteSeat(seatId)) {
        deletedCount++
      }
    })
    return deletedCount
  }

  const updateSeatsStatusBatch = (seatIds: string[], status: Seat['status']): number => {
    let updatedCount = 0
    seatIds.forEach(seatId => {
      if (updateSeat(seatId, { status })) {
        updatedCount++
      }
    })
    return updatedCount
  }

  const updateSystemSettings = (updates: Partial<SystemSettings>) => {
    systemSettings.value = { ...systemSettings.value, ...updates }
  }

  const resetSystemSettings = () => {
    systemSettings.value = { ...defaultSettings }
  }

  const getStatistics = (): StatisticsData => {
    const today = new Date().toISOString().split('T')[0]
    const todayReservations = reservations.value.filter(r => r.date === today)
    const completedReservations = reservations.value.filter(r => r.status === 'completed')
    const cancelledReservations = reservations.value.filter(r => r.status === 'cancelled')
    const expiredReservations = reservations.value.filter(r => r.status === 'expired')
    
    const seatReservationCounts: Record<string, number> = {}
    reservations.value.forEach(r => {
      if (r.status === 'completed' || r.status === 'checked_in') {
        seatReservationCounts[r.seatId] = (seatReservationCounts[r.seatId] || 0) + 1
      }
    })
    
    const popularSeats = Object.entries(seatReservationCounts)
      .map(([seatId, count]) => {
        const seat = getSeatById(seatId)
        return {
          seatId,
          seatNumber: seat?.number || seatId,
          reservationCount: count
        }
      })
      .sort((a, b) => b.reservationCount - a.reservationCount)
      .slice(0, 5)

    const checkedInCount = reservations.value.filter(r => 
      r.status === 'checked_in' || r.status === 'completed'
    ).length
    const totalCompletedCount = completedReservations.length + expiredReservations.length
    
    return {
      totalUsers: 100,
      activeUsersToday: Math.floor(Math.random() * 30) + 10,
      totalReservations: reservations.value.length,
      todayReservations: todayReservations.length,
      completedReservations: completedReservations.length,
      cancelledReservations: cancelledReservations.length,
      expiredReservations: expiredReservations.length,
      averageCheckInRate: totalCompletedCount > 0 ? Math.round((checkedInCount / totalCompletedCount) * 100) : 0,
      peakHours: ['09:00-11:00', '14:00-16:00', '19:00-21:00'],
      popularSeats
    }
  }

  const checkExpiredReservations = () => {
    const now = new Date()
    const timeoutMinutes = systemSettings.value.checkInTimeout
    
    const confirmedReservations = reservations.value.filter(r => r.status === 'confirmed')
    
    confirmedReservations.forEach(reservation => {
      const timeSlot = getTimeSlotById(reservation.timeSlotId)
      if (!timeSlot) return
      
      const reservationDate = new Date(reservation.date)
      const [startHour, startMinute] = timeSlot.startTime.split(':').map(Number)
      reservationDate.setHours(startHour, startMinute, 0, 0)
      
      const expireTime = new Date(reservationDate.getTime() + timeoutMinutes * 60 * 1000)
      
      if (now > expireTime) {
        reservation.status = 'expired'
        
        const seat = getSeatById(reservation.seatId)
        if (seat && seat.status === 'reserved') {
          seat.status = 'available'
        }
        
        recycleTasks.value.push({
          id: `recycle-${Date.now()}-${reservation.id}`,
          reservationId: reservation.id,
          seatId: reservation.seatId,
          seatNumber: seat?.number || reservation.seatId,
          userId: reservation.userId,
          userName: '用户',
          expireTime: expireTime.toISOString(),
          status: 'recycled'
        })
      }
    })
  }

  const manualRecycleReservation = (reservationId: string): boolean => {
    const reservation = reservations.value.find(r => r.id === reservationId)
    if (reservation && reservation.status === 'confirmed') {
      reservation.status = 'expired'
      
      const seat = getSeatById(reservation.seatId)
      if (seat && seat.status === 'reserved') {
        seat.status = 'available'
      }
      
      recycleTasks.value.push({
        id: `recycle-${Date.now()}-${reservation.id}`,
        reservationId: reservation.id,
        seatId: reservation.seatId,
        seatNumber: seat?.number || reservation.seatId,
        userId: reservation.userId,
        userName: '用户',
        expireTime: new Date().toISOString(),
        status: 'recycled'
      })
      
      return true
    }
    return false
  }

  const initMockData = () => {
    import('@/utils/mockData').then(({ mockLibraries, generateSeats, mockTimeSlots, mockReservations }) => {
      libraries.value = [...mockLibraries]
      seats.value = [
        ...generateSeats('lib1', 5),
        ...generateSeats('lib2', 3)
      ]
      timeSlots.value = [...mockTimeSlots]
      reservations.value = [...mockReservations]
      favorites.value = []
      recycleTasks.value = []
    })
  }

  return {
    libraries,
    currentLibraryId,
    currentLibrary,
    seats,
    currentSeats,
    timeSlots,
    reservations,
    favorites,
    studyStats,
    systemSettings,
    recycleTasks,
    setCurrentLibrary,
    getSeatsByFloor,
    getSeatsByType,
    getSeatsByStatus,
    getAvailableSeats,
    createReservation,
    cancelReservation,
    checkIn,
    checkOut,
    getUserReservations,
    toggleFavorite,
    isFavorite,
    getUserFavorites,
    getSeatById,
    getTimeSlotById,
    getLibraryById,
    addSeat,
    addSeatsBatch,
    updateSeat,
    deleteSeat,
    deleteSeatsBatch,
    updateSeatsStatusBatch,
    updateSystemSettings,
    resetSystemSettings,
    getStatistics,
    checkExpiredReservations,
    manualRecycleReservation,
    initMockData
  }
})
