## Project Description

**Font Tester** is a lightweight, clean, and fully desktop-portable font proofing utility built with Electron. It provides a real-time word processing workspace where you can dynamically load local font files or entire type family folders, organize them automatically by subdirectories, and test their scaling and styling configurations on the fly.

### 🌟 Choose Your Flavor:

* **Main Version (Basic):** The classic, straightforward experience. It uses native system window borders and standard frames for a clean, predictable, and distraction-free workspace.
* **Nightly Version (Better):** The premium, enthusiast build. This version strips away the default Windows borders for an ultra-sleek, custom frameless layout, a cascading minimalist menu bar, active formatting button state indicators, and hard window constraint boundaries to prevent layout clipping when resizing.

### ⚠️ A Note on Practicality (Read Before Downloading!)

Let’s be completely honest for a second: **this project is mostly a development test.** While the application is fully functional, highly responsive, and meticulously crafted, nobody in their right mind actually *needs* to download a 100MB standalone desktop application just to preview a font file that their operating system can already open natively in two clicks.

This project exists to explore Electron's capability to interact with native file systems, handle recursive I/O tracking with Chokidar, and manage custom frameless window configurations in a portable, zero-installation executable profile. Download it to test the engineering, but don't blame us for the node_modules weight!