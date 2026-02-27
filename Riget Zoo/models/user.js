const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    loyaltyPoints: { type: Number, default: 0 },
    isAdmin: { type: Boolean, default: false }
});
module.exports = mongoose.model('User', userSchema);

app.post('/api/register', async (req, res) => {
    try {
        // 1. Check if the user already exists
        const existingUser = await User.findOne({ email: req.body.email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email already in use' });
        }

        // 2. Hash the password (10 rounds of salt)
        const hashedPasssword = await bcrypt.hash(req.body.password, 10);

        // 3. Create and save the user
        const newUser = new User({
            email: req.body.email,
            password: hashedPasssword,
            lotaltyPoints: 0
        });

        await newUser.save();
        res.status(201).json({ message: 'Account createed successfully!' });

    } catch (error) {
        res.status(500).json({ message: 'Server error during registration' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        // 1. Find the user by email
        const user = await User.findOne({ email: req.body.email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }       

        // 2. Compare the provided password with the hashed password
        const isMatch = await bcrypt.compare(req.body.password, user.password);

        if (isMatch) {
            res.json({ 
                message: 'Login successful',
                userId: user._id,
            });
        } else {
            res.status(400).json({ message: 'Invalid email or password' });
        }

    } catch (error) {
        res.status(500).json({ message: 'Server error during login' });
    }
});

// Example code for your Login page script
const loginForm = document.getElementById('loginForm');
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    
    if (response.ok) {
        
        localStorage.setItem('userId', data.userId);
        window.location.href = '/dashboard.html';
    } else {
        alert(data.message);
    }
});

app.post('/api/book-zoo', async (req, res) => {
    try {
        const { userId, ticketType, price, visitDate } = req.body;

        // 1. Create ticket in database
        const newTicket = new Ticket({
            userId,
            ticketType,
            price,
            visitDate
        });
        await newTicket.save();

        // 2. Update user's loyalty points
        const earnedPoints = price * 10;

        // 3. Update the user's loyalty points using $inc
        await User.findByIdAndUpdate(userId, { 
            $inc: { loyaltyPoints: earnedPoints } 
        });

        res.status(200).json({
            message: 'Ticket booked successfully!',
            pointsAdded: earnedPoints
        });

    } catch (error) {
        res.status(500).json({ message: 'Booking failed due to server error' });
    }
});

const HotelBooking = require('./hotelBooking'); // Corrected filename if necessary

app.post('/api/book-hotel', async (req, res) => {
    try {
        const { userId, roomType, totalPrice, checkIn, checkOut } = req.body;

        // 1 Save the hotel booking
        const newStay = new HotelBooking({
            userId,
            roomType,
            totalPrice,
            checkIn,
            checkOut
        });
        await newStay.save(); 

        // 2. Calculate loyalty points
        const earnedPoints = totalPrice * 20;

        // 3. Update the user's loyalty points using $inc
        await User.findByIdAndUpdate(userId, { 
            $inc: { loyaltyPoints: earnedPoints } 
        });

        res.status(200).json({
            message: 'Hotel booked successfully!',
            pointsAdded: earnedPoints
        });

    } catch (error) {
        res.status(500).json({ message: 'Hotel booking failed due to server error' });
    }
});

async function handleBooking() {
    const userId = localStorage.getItem('userId');
    const bookingData = {
        userId: userId,
        ticketType: 'Adult',
        price: 25.00,
        visitDate: '2024-08-12'
    };

    const response = await fetch('/api/book-zoo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
    });

    if (response.ok) {
        alert('Booking successful! Loyalty points have been updated.');
    }
}

app.get('/api/dashboard/:userId', async (req, res) => {
    try {
        // 1. Find the User's basic info
        const user = await User.findById(req.params.userId);

        // 2 Find users zoo tickets
        const tickets = await Ticket.find({ userId: req.params.userId });

        // 3. Find users hotel bookings
        const hotelBookings = await HotelBooking.find({ userId: req.params.userId }) || []; // Ensure it's an array

        // 4. Send it all back to the client
        res.json({
            email: user.email,
            points: user.loyaltyPoints,
            ticketcount: tickets.length,
            hotelBookingCount: hotels
        });
    } catch (error) {
        res.status(500).json({ message: 'Failed to load dashboard data' });
    }
});

async function loadDashboard() {
  // 1. Get the ID we saved during login (Part 3)
  const userId = localStorage.getItem("userId");

  if (!userId) {
    window.location.href = "/login.html"; // Kick them out if not logged in
    return;
  }

  // 2. Fetch the data from our new API
  const response = await fetch(`/api/dashboard/${userId}`);
  const data = await response.json();

  // 3. Update the UI
  document.getElementById("displayEmail").innerText = data.email;
  document.getElementById("displayPoints").innerText = data.points;

  // 4. Tier Logic (Great for OSP 'Complex Logic' marks)
  if (data.points >= 5000) {
    document.getElementById("tierStatus").innerText = "Gold Member";
    document.getElementById("tierStatus").style.color = "gold";
  }

  // 5. List the Hotel Stays
  const hotelContainer = document.getElementById("hotelList");
  if (data.hotelBookings.length === 0) {
    hotelContainer.innerHTML = "<p>No bookings yet. Start exploring!</p>";
  } else {
    data.hotelBookings.forEach(stay => {
      hotelContainer.innerHTML += `
        <div class="booking-item">
          <p><strong>${stay.roomType}</strong></p>
          <p>Check-in: ${new Date(stay.checkIn).toLocaleDateString()}</p>
        </div>
      `;
    });
  }
}

// Run the function when the page loads
window.onload = loadDashboard;

app.delete('/api/cancel-hotel/:bookingId', async (req, res) => {
  try {
    // 1. Find booking details first so we know how many points to take
    const booking = await HotelBooking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // 2. Calculate points to remove (same maths as Part 4)
    const pointsToRemove = booking.totalPrice * 20;

    // 3. Update the user: deduct loyalty points
    await User.findByIdAndUpdate(booking.userId, {
      $inc: { loyaltyPoints: -pointsToRemove }
    });

    // 4. Delete the booking
    await HotelBooking.findByIdAndDelete(req.params.bookingId);

    res.json({ message: "Booking cancelled and points updated." });
  } catch (error) {
    res.status(500).json({ message: "Error during cancellation" });
  }
});

data.hotelBookings.forEach(stay => {
  hotelContainer.innerHTML += `
    <div class="booking-item">
      <p><strong>${stay.roomType}</strong></p>
      <p>Check-in: ${new Date(stay.checkIn).toLocaleDateString()}</p>
      <button class="btn-cancel" onclick="cancelStay('${stay._id}')">Cancel</button>
    </div>
  `;
});

async function cancelStay(bookingId) { 
  // Function is used in the code, ensure it's called appropriately
  // 1. Always confirm (Good UX!)
  if (!confirm("Are you sure? This will also remove the loyalty points earned for this stay.")) {
    return;
  }

  const response = await fetch(`/api/cancel-hotel/${bookingId}`, {
    method: "DELETE"
  });

  if (response.ok) {
    alert("Stay cancelled.");
    location.reload(); // Refresh dashboard
  } else {
    alert("Could not cancel booking.");
  }
}
