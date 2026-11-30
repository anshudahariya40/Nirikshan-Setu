# 🌉 Nirikshan Setu

### Speak your complaint. Track it to resolution. 🎙️

**Nirikshan Setu** is an audio-first web app that bridges the gap between citizens and civic authorities. Citizens report problems by simply speaking in their own language, and every step of the complaint is tracked and managed with voice.

> *"Setu" means bridge, and that is what this project is: a bridge between people and the authorities who serve them.* 🤝

Built for the **Scaler x Wispr Flow "India Runs on Voice" Hackathon** 🇮🇳

---

## 😟 The Problem

- 📝 Complaint forms are long, text-heavy and often only in English
- ⌨️ Many citizens cannot type well or are not comfortable with forms
- 🕳️ After filing, there are no updates and no proof that anyone saw the complaint
- 📂 Authorities receive scattered, unstructured complaints that are hard to sort, assign and close

## 💡 Our Solution

Nirikshan Setu lets a citizen **talk instead of type**:

1. 🎙️ Speak the complaint in your own language
2. 🤖 The app understands it and fills in the category and details automatically
3. 🔊 It reads the complaint back so you can confirm it
4. 📨 It goes to the right department
5. 📍 Every step (received, assigned, in progress, resolved) is tracked
6. ⭐ Check status, give feedback, or reopen the complaint by voice

## ✨ Features

- 🎙️ **Audio-first design:** the whole flow works by voice
- 🗣️ **Automatic complaint understanding:** category and details filled in for you
- ✅ **Read-back confirmation:** fewer wrong or duplicate complaints
- 🔐 **OTP login:** secure mobile number verification over SMS
- 📊 **Admin dashboard:** one place to see, assign and close complaints
- 🔄 **Step-by-step tracking:** clear status from filing to resolution
- ⌨️ **Typed fallback:** the service still works if voice is unavailable

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js |
| Database | SQLite |
| Login | SMS OTP via SMS Gate |
| Speech to text | [add your speech service] |
| AI understanding | [add your AI model/service] |
| Frontend | [add your frontend, e.g. HTML/CSS/JS] |

## 🚀 Getting Started

### 📋 Prerequisites

- Node.js (v18 or newer recommended)
- npm

### 📥 Installation

```bash
# 1. Clone the repo
git clone https://github.com/anshudahariya40/Civic-Nirikshan.git
cd Civic-Nirikshan

# 2. Install dependencies
npm install

# 3. Start the app
npm start
```

Then open **http://localhost:3000** in your browser. 🎉

> ✅ The app starts **without a `.env` file**. In that case it uses safe defaults, and SMS is not sent for real (see Demo Mode below).

## ⚙️ Environment Variables (optional)

To turn on real SMS login, copy the example file and fill in your own values:

```bash
cp .env.example .env
```

| Variable | What it is |
|---|---|
| `PORT` | Port the server runs on (default `3000`) |
| `SQLITE_DATABASE_PATH` | Where the SQLite database file is stored |
| `AUTH_TOKEN_SECRET` | Secret used to sign login tokens (use at least 32 random bytes) |
| `ADMIN_MOBILE` | Authorized 10-digit mobile number for admin access |
| `SMSGATE_API_URL` | SMS Gate API address |
| `SMSGATE_USERNAME` | SMS Gate username |
| `SMSGATE_PASSWORD` | SMS Gate password |

🔒 **Never commit your real `.env` file.** It is listed in `.gitignore`.

## 🧪 Demo Mode (for judges)

If SMS credentials are not set, the app runs in **demo mode**: no real SMS is sent, and the OTP is shown in the server console instead. This lets you try the full flow without any secrets. 👩‍⚖️

**Quick demo steps:**
1. Run `npm start` and open `http://localhost:3000`
2. Log in with any mobile number and read the OTP from the terminal
3. Speak (or type) a complaint, for example: *"There is a large pothole near the main market"*
4. Confirm the read-back, then submit
5. Check the status and the admin view 📊

## 📸 Screenshots

<!-- Add screenshots here -->
| Home | Voice complaint | Admin dashboard |
|---|---|---|
| *add image* | *add image* | *add image* |

## 🗺️ Roadmap

- 🌐 More Indian languages
- 📍 Automatic location detection and map view
- 📷 Photo attachments with voice complaints
- 🔔 Voice and SMS status updates for citizens
- 🏛️ Ward-wise analytics for municipal bodies

## 👥 Team

- **[Your Name]** 💻 [GitHub profile link]

## 📄 License

[Add a license, e.g. MIT]

---

⭐ If you like this project, give it a star! Made with ❤️ and a lot of 🎙️ for India.
