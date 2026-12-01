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

## 2. Publish it free on GitHub Pages

**You'll need:** a free GitHub account and Git installed (`git --version` in the VS Code terminal to check).

1. On github.com, click **New repository**. Name it `study-toolkit`, set it to **Public**, and don't add a README.
2. In VS Code, open the terminal (**Ctrl + `**) and run:

   ```bash
   git init
   git add .
   git commit -m "First version of Study Toolkit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/study-toolkit.git
   git push -u origin main
   ```

   (Alternatively, use the **Source Control** panel: click **Publish to GitHub** and pick *public*.)
3. On GitHub, go to the repo's **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: main / (root)**, then click **Save**.
4. After about a minute, the site is live at
   **`https://YOUR-USERNAME.github.io/study-toolkit/`**

To update the site later, edit the files, then `git add . && git commit -m "update" && git push`. GitHub redeploys automatically.

## Ideas for next features

- Export/import the flashcard deck as a file to share with classmates
- Weighted-grade calculator ("what do I need on the final?")
- Dark mode toggle
- A custom domain (Settings → Pages → Custom domain)
