const hotelSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    roomType: { type: String, required: true },
    checkIn: { type: Date, required: true },
    totalPrice: { type: Number, required: true },
});
module.exports = mongoose.model('HotelBooking', hotelSchema);