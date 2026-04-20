import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Library, Seat, TimeSlot, Reservation, Favorite, StudyStats } from '@/types'
import { mockLibraries, mockSeats, mockTimeSlots, mockReservations, mockFavorites, mockStudyStats } from '@/utils/mockData'

export const useLibraryStore = defineStore('library', () => {
  const libraries = ref<Library[]>(mockLibraries)
  const currentLibraryId = ref<string>(mockLibraries[0]?.id || '')
  const seats = ref<Seat[]>(mockSeats)
  const timeSlots = ref<TimeSlot[]>(mockTimeSlots)
  const reservations = ref<Reservation[]>(mockReservations)
  const favorites = ref<Favorite[]>(mockFavorites)
  const studyStats = ref<StudyStats>(mockStudyStats)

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
    getLibraryById
  }
})
