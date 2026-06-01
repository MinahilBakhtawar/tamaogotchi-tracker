# TaskiPet 🐾

### project-1-web-application-development-group2-codecrafters

---

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?logo=react&logoColor=white&style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Backend-Flask-000000?logo=flask&logoColor=white&style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Database-Firebase%20Firestore-FFCA28?logo=firebase&logoColor=white&style=for-the-badge"/>
  <img src="https://img.shields.io/badge/UI-Bootstrap-7952B3?logo=bootstrap&logoColor=white&style=for-the-badge"/>
  <img src="https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white&style=for-the-badge"/>
</p>

---

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#features">Features</a></li>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

---

## About The Project

Task trackers and habit managers can be quite mundane. **TaskiPet** makes productivity fun and engaging!  
Inspired by Tamagotchi style virtual pets, TaskiPet gamifies your daily habits and helps you stay consistent by rewarding you for progress.

### Features

- Create and track habits of varying frequencies
- Gain XP and rewards for completing tasks
- Watch your virtual pet grow healthier and happier as you stay productive
- Unlock new accessories and share your journey with friends

TaskiPet turns your everyday productivity into an interactive, rewarding experience so being consistent isn't boring anymore.

---

## Built With

This project combines a **Python Flask backend** with a **React frontend**, integrated through **Firebase Firestore** for data storage.

- ![Flask][Flask-badge] **Flask**: lightweight Python backend framework
- ![React][React-badge] **React**: frontend library for dynamic UI
- ![Firebase][Firebase-badge] **Firebase Firestore**: NoSQL cloud database
- ![Bootstrap][Bootstrap-badge] **Bootstrap**: responsive UI components
- ![Vercel][Vercel-badge] **Vercel**: frontend hosting and deployment

<p align="right">(<a href="#top">back to top</a>)</p>

---

## Getting Started

### Prerequisites

You’ll need the following installed:

- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js & npm](https://nodejs.org/)
- [Git](https://git-scm.com/)
- A Firebase account (for Firestore access)

### Installation

### 1. **Clone the repository**

```bash
git clone https://github.com/Codecrafters/project-1-web-application-development-group2-codecrafters.git
cd project-1-web-application-development-group2-codecrafters
```

---

### 2. **Install requirements**

### Backend

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### Frontend

```bash
cd frontend

nvm install
nvm use

npm i
```

---

### Test Suite

```bash
cd backend

pytest tests/ -v

```

---

### 3. **Add Firebase configs**

**Frontend:**  
Create a file at `frontend/.env.local`  
→ In Firebase Console: _Project settings → Scroll down → Copy config snippet_

```bash
VITE_FB_API_KEY=your_key
VITE_FB_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FB_PROJECT_ID=your_project
VITE_FB_STORAGE_BUCKET=your_project.appspot.com
VITE_FB_MESSAGING_SENDER_ID=1234567890
VITE_FB_APP_ID=1:1234567890:web:abcdef
VITE_BACKEND_URL=http://127.0.0.1:5000
```

**Backend:**  
Create a file at `backend/service-account.json`  
→ In Firebase Console: _Project settings → Service accounts → Generate new private key_

---

### 4. **Run the backend**

From root:
```bash
python3 backend/wsgi.py
```

App runs at [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

### 5. **Run the frontend**

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at [http://127.0.0.1:5173](http://127.0.0.1:5173)

---

### 6. **Visit the app**

Open your browser and go to  
**[http://127.0.0.1:5173](http://127.0.0.1:5173)**

<p align="right">(<a href="#top">back to top</a>)</p>

<!--<p align="right">(<a href="#readme-top">back to top</a>)</p>-->

## Usage

Once the app is running, you can start using your Tamagotchi-style task tracker right away:  **https://taskipet.vercel.app/**

---

### **1. Create or Log Into Your Account**
Sign in using your Google account to get started.  
Your virtual pet and tasks will be linked to your account.

![login](assets/login.png)

---

### **2. Landing page**
you will see the landing page with your tamagotchi pet! You can give it a custom name, see your unlocked accessories, and check your streaks, XPs and multiplier here.

![Homepage](assets/homepage.png)

---

### **3. Add Tasks**
Create tasks with:
- Title  
- Category  
- Due date  
- Difficulty (affects XP gained)  
- Optional notes  

Here you can see your active, completed and missed tasks.
![tasks](assets/tasks.png)
---

### **4. Complete Tasks to Care for Your Tamagotchi**
Checking off tasks will:
- Earn you experience points  
- Increase your XP multiplier  
- Unlock accessories for your pet  
Your productivity directly helps your Tamagotchi level up!

---

### **5. Add Friends**
Use the **Friends** tab to search and connect with friends on the platform.
![Friends](assets/friends.png)
---

### **6. View Your Badges**
Visit the **Badges** tab to see all badges you’ve unlocked.
![Badges](assets/badges.png)
---

### **7. Leaderboard**
Check the **Leaderboard** tab to see how you stack up against your friends in XPs and in streaks!
![Leaderboard](assets/leaderboard.png)

---

### **8. Stats Tracking**
The **Stats** tab gives you:
- Weekly summaries  
- Yearly summaries  

![Stats](assets/summary.png)

---


<!--<p align="right">(<a href="#readme-top">back to top</a>)</p>-->
<p align="right">(<a href="#top">back to top</a>)</p>

<!-- ROADMAP -->

## Roadmap

- Core Habit tracking
- Pet level up and XP system
- Accessory unlocks
- Social sharing and leaderboard

See the open issues for a full list of proposed features (and known issues).

<!-- insert link for open issues-->
<!--<p align="right">(<a href="#readme-top">back to top</a>)</p>-->

<p align="right">(<a href="#top">back to top</a>)</p>

<!-- CONTRIBUTING -->

## Contributing

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Top contributors:

1. Minahil
2. Hanson
3. Ben
4. Justin

<!-- ACKNOWLEDGMENTS -->

## Acknowledgements

We would like to express our gratitude to everyone who supported the development of this project.

- **Flask**, **React**, **Firebase**, and **Bootstrap** communities for their excellent documentation and tools
- **Vercel** for reliable hosting and deployment
- Our team members (Minahil, Hanson, Ben, and Justin) for their collaboration and creativity throughout the project

Special thanks to the open-source community for maintaining the libraries and tools that made this project possible.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
<!-- https://www.markdownguide.org/basic-syntax/#reference-style-links -->

[contributors-shield]: https://img.shields.io/github/contributors/github_username/repo_name.svg?style=for-the-badge
[contributors-url]: https://github.com/github_username/repo_name/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/github_username/repo_name.svg?style=for-the-badge
[forks-url]: https://github.com/github_username/repo_name/network/members
[stars-shield]: https://img.shields.io/github/stars/github_username/repo_name.svg?style=for-the-badge
[stars-url]: https://github.com/github_username/repo_name/stargazers
[issues-shield]: https://img.shields.io/github/issues/github_username/repo_name.svg?style=for-the-badge
[issues-url]: https://github.com/github_username/repo_name/issues
[license-shield]: https://img.shields.io/github/license/github_username/repo_name.svg?style=for-the-badge
[license-url]: https://github.com/github_username/repo_name/blob/master/LICENSE.txt
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[linkedin-url]: https://linkedin.com/in/linkedin_username
[product-screenshot]: images/screenshot.png

<!-- Shields.io badges. You can a comprehensive list with many more badges at: https://github.com/inttter/md-badges -->

[Next.js]: https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white
[Next-url]: https://nextjs.org/
[React.js]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[React-url]: https://reactjs.org/
[Vue.js]: https://img.shields.io/badge/Vue.js-35495E?style=for-the-badge&logo=vuedotjs&logoColor=4FC08D
[Vue-url]: https://vuejs.org/
[Angular.io]: https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white
[Angular-url]: https://angular.io/
[Svelte.dev]: https://img.shields.io/badge/Svelte-4A4A55?style=for-the-badge&logo=svelte&logoColor=FF3E00
[Svelte-url]: https://svelte.dev/
[Laravel.com]: https://img.shields.io/badge/Laravel-FF2D20?style=for-the-badge&logo=laravel&logoColor=white
[Laravel-url]: https://laravel.com
[Bootstrap.com]: https://img.shields.io/badge/Bootstrap-563D7C?style=for-the-badge&logo=bootstrap&logoColor=white
[Bootstrap-url]: https://getbootstrap.com
[JQuery.com]: https://img.shields.io/badge/jQuery-0769AD?style=for-the-badge&logo=jquery&logoColor=white
[JQuery-url]: https://jquery.com
[Flask-badge]: https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white
[React-badge]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[Firebase-badge]: https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=firebase&logoColor=FFCA28
[Bootstrap-badge]: https://img.shields.io/badge/Bootstrap-563D7C?style=for-the-badge&logo=bootstrap&logoColor=white
[Vercel-badge]: https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white
[Flask-badge]: https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white
[React-badge]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[Firebase-badge]: https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=firebase&logoColor=FFCA28
[Bootstrap-badge]: https://img.shields.io/badge/Bootstrap-563D7C?style=for-the-badge&logo=bootstrap&logoColor=white
[Vercel-badge]: https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white