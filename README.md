# Chess Grandmaster 🎯♟️

A premium, feature-rich web-based chess game with AI opponent, built with Flask and Python.

![Chess Grandmaster](https://img.shields.io/badge/Chess-Grandmaster-6366f1)
![Python](https://img.shields.io/badge/Python-3.8+-blue)
![Flask](https://img.shields.io/badge/Flask-2.0+-green)

## ✨ Features

### 🎮 Gameplay
- **Smart AI Opponent** with 3 difficulty levels (Easy, Medium, Hard)
- **Move Validation** using python-chess library
- **Legal Move Indicators** - Visual dots showing where pieces can move
- **Undo Moves** - Take back your last move
- **Move History** - Complete game notation in standard chess format
- **Captured Pieces Display** - Graveyard showing captured pieces

### 🎨 Visual & Audio
- **3 Premium Themes** - Neon (default), Wood, and Emerald
- **Glassmorphism UI** - Modern, sleek design with backdrop blur
- **Smooth Animations** - Piece movements, highlights, and transitions
- **Sound Effects** - Move, capture, check, and game over sounds
- **Responsive Design** - Works on desktop and mobile

### 🧠 AI Features
- **Minimax Algorithm** with Alpha-Beta pruning
- **Position Evaluation** using piece-square tables
- **Adjustable Difficulty**:
  - Easy (Depth 1) - Beginner friendly
  - Medium (Depth 3) - Balanced challenge
  - Hard (Depth 5) - Strong tactical play

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- pip (Python package manager)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Ezhilan24/Chess-Grandmaster.git
cd Chess-Grandmaster
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

4. Open your browser and navigate to:
```
http://localhost:5000
```

## 🎯 How to Play

1. **Select a piece** by clicking on it (you play as White)
2. **Legal moves** will appear as dots on the board
3. **Click a highlighted square** to move
4. The **AI will automatically respond** as Black
5. Use the **difficulty selector** to adjust AI strength
6. Click **"↩️ Undo Move"** to take back your last move
7. Try different **themes** using the color circles

## 🛠️ Technology Stack

- **Backend**: Python, Flask
- **Chess Engine**: python-chess
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Audio**: Web Audio API
- **Design**: CSS Grid, Glassmorphism, Custom Animations

## 📁 Project Structure

```
chess_app/
├── app.py                 # Flask backend with AI logic
├── requirements.txt       # Python dependencies
├── templates/
│   └── index.html        # Main HTML template
├── static/
│   ├── css/
│   │   └── style.css     # Styles and themes
│   └── js/
│       └── main.js       # Game logic and interactions
```

## 🎨 Themes

- **Neon** (Default) - Vibrant purple/blue gradient
- **Wood** - Classic wooden board aesthetic
- **Emerald** - Elegant green theme

## 🔊 Sound Effects

The game includes procedurally generated sound effects:
- **Move** - Soft tone for regular moves
- **Capture** - Sharp click for captures
- **Check** - Alert sound when king is in check
- **Game Over** - Victory melody on checkmate

## 🎯 Features Roadmap

- [ ] Online multiplayer with WebSockets
- [ ] Game analysis and evaluation bar
- [ ] Opening book with name display
- [ ] Puzzle mode with daily challenges
- [ ] PGN export/import
- [ ] More board themes and piece sets
- [ ] Chess clock with time controls

## 📝 License

This project is open source and available under the MIT License.

## 👨‍💻 Author

**Ezhilan**
- GitHub: [@Ezhilan24](https://github.com/Ezhilan24)

## 🙏 Acknowledgments

- [python-chess](https://python-chess.readthedocs.io/) for the chess engine
- [Flask](https://flask.palletsprojects.com/) for the web framework
- Unicode chess pieces for the beautiful piece rendering

---

**Enjoy playing Chess Grandmaster!** ♟️✨
