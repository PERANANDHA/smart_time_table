# Smart Time Table Generator

## How to run the project (Step-by-Step)

### Option 1: The Quick Way (Recommended)
You have a handy script already set up that handles everything for you.

1. Open **PowerShell** (or the VS Code terminal).
2. Navigate to your project folder (if you aren't already there):
   ```powershell
   cd c:\Users\PERANANDHA\Desktop\Smart_Time_Table
   ```
3. Run the startup script:
   ```powershell
   .\run_project.ps1
   ```
*This will automatically kill any old stuck processes and open two new terminal windows—one running your backend and the other running your frontend.*

---

### Option 2: The Manual Way
If you prefer to start them individually in your own terminal tabs:

**Step 1: Start the Backend**
1. Open a terminal and navigate to the backend folder:
   ```powershell
   cd c:\Users\PERANANDHA\Desktop\Smart_Time_Table\backend
   ```
2. Start the backend development server:
   ```powershell
   npm run dev
   ```

**Step 2: Start the Frontend**
1. Open a **second** new terminal tab/window and navigate to the frontend folder:
   ```powershell
   cd c:\Users\PERANANDHA\Desktop\Smart_Time_Table\frontend
   ```
2. Start the Angular application:
   ```powershell
   npm run start
   ```

*(Your frontend will typically be accessible at `http://localhost:4200` once it finishes compiling!)*
