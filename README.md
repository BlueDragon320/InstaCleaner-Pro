# InstaCleaner Pro 🚀

InstaCleaner Pro is a premium, automated Google Chrome extension designed to help you quickly bulk-unlike posts and bulk-delete comments on Instagram. Featuring a gorgeous adaptive UI that can dock directly into the page layout as a sidebar, it automates repetitive clicking sequences to clean up your social footprint safely and efficiently.

Made with 💜 by **BlueDragon320 :)**

---

## 🧐 What is InstaCleaner?
InstaCleaner is a lightweight developer utility extension that sits inside your browser and takes the pain out of managing your past Instagram interactions. Instead of manually clicking three buttons per post to unlike it or delete a comment, InstaCleaner automates the selector loop directly inside your active Instagram tab.

---

## 🛠️ What it Does
* **Likes Cleanup**: Automates unliking your liked posts.
* **Comments Cleanup**: Automates deleting your comments.
* **Clean Up Both (Sequential Automation)**: Starts with Likes and automatically transitions to Comments in one single execution flow!
* **Fixed Batching (10 at a time)**: Selects exactly 10 items per cycle to stay compliant with Instagram's safety constraints and avoid glitches.
* **Dynamic Infinite Scroll Loader**: Automatically scrolls the page exactly 1 time and polls for up to 10 seconds to wait for slow servers to load older items when the DOM runs low.
* **Error Modal Auto-Dismiss**: Intercepts "Something went wrong" glitches, clicks "OK" automatically, and retries the batch immediately.
* **Dock to Page Sidebar**: Integrates a toggle button that drops the UI directly onto the right-hand side of Instagram (using 20% of the screen width) so you can automate while keeping the page fully accessible.
* **Real-Time Dashboards**: Separate live counters display exactly how many Likes have been unliked and Comments have been deleted in real-time.

---

## 📦 How to Install it in Chrome

1. **Download / Copy the Folder**:
   Ensure you have the `InstaCleaner-Pro` folder containing these files on your local drive:
   * `manifest.json`
   * `popup.html`
   * `popup.js`
   * `content.js`
2. **Open Extensions Page**:
   In your Google Chrome browser address bar, type `chrome://extensions/` and hit Enter.
3. **Enable Developer Mode**:
   Toggle the **"Developer mode"** switch in the top-right corner of the Extensions page to **ON**.
4. **Load Unpacked Extension**:
   Click the **"Load unpacked"** button in the top-left corner.
5. **Select Directory**:
   Select the `InstaCleaner-Pro` folder and click **Open/Select Folder**.
6. The extension is now loaded and will appear in your Chrome Extension puzzle-piece menu!

---

## 🚨 Prerequisites (Things to be ready with)
Before triggering any automation, make sure:
1. You are **logged in** to your Instagram account in Chrome.
2. Navigate directly to your Instagram Interactions page at:
   👉 **[https://www.instagram.com/your_activity/interactions/likes/](https://www.instagram.com/your_activity/interactions/likes/)**
   *(Make sure you are on this page before opening the extension!)*

---

## 🚀 Procedure to Use (Step-by-Step)

### Step 1: Open the Extension
Click the **puzzle-piece icon** in the top-right of your Chrome toolbar and select **InstaCleaner Pro**.

### Step 2: Dock the Extension (Optional but Recommended)
Click the **"Dock to Sidebar"** button at the top of the popup. The extension will morph into a compact panel occupying 20% of the right-hand side of the Instagram tab, shifting the webpage margin over so nothing overlaps!

### Step 3: Configure your Limit
Under **"Total Cleanup Limit"**, enter the total number of items you want to clean up (e.g., `50`). 

### Step 4: Run the Action
Choose one of the cleanup paths:
* **Unlike Recent**: Unlikes posts up to the limit (10 items per batch).
* **Delete Recent**: Deletes comments up to the limit (10 items per batch).
* **Clean Up Both** *(Recommended)*: Starts by unliking Likes. Once the limit is met or Likes are exhausted, it automatically navigates your browser to the Comments page, resets the batch counter, and deletes Comments up to the limit.

### Step 5: Monitor Progress & Stop
Watch the real-time **"Likes Unliked"** and **"Comments Deleted"** counters update. If you need to pause, click the red **"Stop Automation"** button.

---

## 📝 Walkthrough Example: Running "Clean Up Both" (Limit: 25)

1. You navigate to your Instagram Likes page, open the extension, and type `25` in the limit input.
2. You click **"Clean Up Both"**.
3. **Batch 1**: Script clicks "Select", selects 10 liked posts, clicks "Unlike", and confirms. 
   * *Status: Likes Unliked: 10, Comments Deleted: 0.*
4. **Batch 2**: Script selects 10 liked posts, clicks "Unlike", and confirms.
   * *Status: Likes Unliked: 20, Comments Deleted: 0.*
5. **Batch 3**: Script needs 5 more likes to reach the limit of 25. It selects 5 likes, clicks "Unlike", and confirms.
   * *Status: Likes Unliked: 25, Comments Deleted: 0.*
6. **Navigation**: Script detects the Likes phase is complete, displays a transition message, and redirects the tab to the Comments page.
7. **Batch 4**: Comments page loads. Script clicks "Select", selects 10 comments, clicks "Delete", and confirms.
   * *Status: Likes Unliked: 25, Comments Deleted: 10.*
8. **Batch 5**: Script selects 10 comments, clicks "Delete", and confirms.
   * *Status: Likes Unliked: 25, Comments Deleted: 20.*
9. **Batch 6**: Script selects the remaining 5 comments, clicks "Delete", and confirms.
   * *Status: Likes Unliked: 25, Comments Deleted: 25.*
10. **Finished**: The script displays `"Finished!"` and returns to idle state.

---

### Made by **BlueDragon320 :)**
