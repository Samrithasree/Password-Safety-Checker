# 🛡️ Password Safety Checker Pro (God Mode)

A modern, high-performance Chrome Extension designed to protect your digital identity in real-time. This extension goes beyond basic strength checking, offering intelligent phishing protection and data breach detection—all while keeping your passwords 100% private.

## ✨ Key Features

- **🚀 Real-Time Strength Analysis:** Visually analyze password security as you type with professional grade feedback.
- **🔍 HIBP Breach Integration:** Checks your passwords against billions of leaked credentials using the "Have I Been Pwned" API (Secure k-Anonymity model).
- **🛡️ Phishing Domain Guard:** Detects typosquatting and look-alike domains (e.g., `g00gle.com`) to prevent identity theft.
- **🪄 On-Page Quick Gen:** A magic sparkle icon appears on idle fields to instantly fill them with high-entropy, 16-character passwords.
- **👁️ Visibility Toggle:** Subtle "eye" icon to quickly show/hide passwords for easy verification.
- **💎 Premium UI:** Sleek glassmorphism design with color-coded feedback and smart auto-hide tooltips.

## 🔒 Privacy & Security

Security is the core of this project:
- **Zero Storage:** We never store your passwords.
- **K-Anonymity Hashing:** Breach checks are performed by sending only a partial SHA-1 hash prefix. Your actual password never leaves your browser.
- **Local Analysis:** Strength checking and phishing detection are performed entirely on your machine.

## 🛠️ Technology Stack

- **Manifest V3:** The latest Chrome extension standard.
- **Vanilla JavaScript:** Fast, lightweight, and dependency-free.
- **SubtleCrypto API:** Secure, native browser hashing (SHA-1).
- **Modern CSS3:** Premium glassmorphism effects and animations.

## 🚀 Installation

1. Download or clone this repository.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right.
4. Click **Load unpacked** and select the extension folder.
5. (Optional) For testing local files, go to **Details** and enable **Allow access to file URLs**.

## 📄 License
MIT License - Feel free to use and modify for your own projects!
