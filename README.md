# Study Toolkit

Free study tools for college students: a **GPA calculator**, a **Pomodoro focus timer**, an **assignment tracker** and **flashcards**.
You don't need an account or a server. Everything is saved in the visitor's own browser (localStorage).

## Files

```
study-toolkit/
├── index.html   ← page structure
├── styles.css   ← look and feel
├── app.js       ← all four tools
└── README.md
```

## 1. Run it in VS Code

1. Unzip the folder, open VS Code, and choose **File → Open Folder…** → `study-toolkit`.
2. Install the **Live Server** extension (by Ritwick Dey) from the Extensions panel.
3. Right-click `index.html` → **Open with Live Server**. The site opens at `http://127.0.0.1:5500`, and it reloads every time you save a file.


To update the site later, edit the files, then `git add . && git commit -m "update" && git push`. GitHub redeploys automatically.
