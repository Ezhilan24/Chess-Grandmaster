import flask
from flask import Flask, render_template, jsonify, request
import chess
import chess.pgn
import math
import io

app = Flask(__name__)

# Game state
board = chess.Board()

# --- AI Logic (Minimax with Alpha-Beta Pruning) ---
# Piece values
PIECE_VALUES = {
    chess.PAWN: 100,
    chess.KNIGHT: 320,
    chess.BISHOP: 330,
    chess.ROOK: 500,
    chess.QUEEN: 900,
    chess.KING: 20000
}

# Simple Piece-Square Tables (simplified for brevity)
PAWN_TABLE = [
    0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5,  5, 10, 25, 25, 10,  5,  5,
    0,  0,  0, 20, 20,  0,  0,  0,
    5, -5,-10,  0,  0,-10, -5,  5,
    5, 10, 10,-20,-20, 10, 10,  5,
    0,  0,  0,  0,  0,  0,  0,  0
]

KNIGHT_TABLE = [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
]

def evaluate_board(board):
    if board.is_checkmate():
        if board.turn: return -99999 # Black wins (current turn is White)
        else: return 99999 # White wins
    if board.is_stalemate() or board.is_insufficient_material(): return 0
    
    score = 0
    for sq in chess.SQUARES:
        piece = board.piece_at(sq)
        if piece:
            value = PIECE_VALUES[piece.piece_type]
            
            # Position bonus (Mirror for black)
            if piece.piece_type == chess.PAWN:
                table_score = PAWN_TABLE[sq] if piece.color == chess.WHITE else PAWN_TABLE[chess.square_mirror(sq)]
                value += table_score
            elif piece.piece_type == chess.KNIGHT:
                table_score = KNIGHT_TABLE[sq] if piece.color == chess.WHITE else KNIGHT_TABLE[chess.square_mirror(sq)]
                value += table_score
            
            if piece.color == chess.WHITE:
                score += value
            else:
                score -= value
    return score

def minimax(board, depth, alpha, beta, maximizing_player):
    if depth == 0 or board.is_game_over():
        return evaluate_board(board)

    if maximizing_player:
        max_eval = -math.inf
        for move in board.legal_moves:
            board.push(move)
            eval = minimax(board, depth - 1, alpha, beta, False)
            board.pop()
            max_eval = max(max_eval, eval)
            alpha = max(alpha, eval)
            if beta <= alpha:
                break
        return max_eval
    else:
        min_eval = math.inf
        for move in board.legal_moves:
            board.push(move)
            eval = minimax(board, depth - 1, alpha, beta, True)
            board.pop()
            min_eval = min(min_eval, eval)
            beta = min(beta, eval)
            if beta <= alpha:
                break
        return min_eval

def get_best_move(board, depth=2):
    best_move = None
    best_value = -math.inf if board.turn == chess.WHITE else math.inf
    
    # Sort captures first for better pruning
    sorted_moves = sorted(board.legal_moves, key=lambda m: board.is_capture(m), reverse=True)

    for move in sorted_moves:
        board.push(move)
        board_value = minimax(board, depth - 1, -math.inf, math.inf, not board.turn)
        board.pop()
        
        if board.turn == chess.WHITE:
            if board_value > best_value:
                best_value = board_value
                best_move = move
        else:
            if board_value < best_value:
                best_value = board_value
                best_move = move
                
    return best_move

# --- Routes ---

@app.route('/')
def index():
    return render_template('index.html')

def get_captured_pieces():
    # Count current pieces
    current_counts = {}
    for color in [chess.WHITE, chess.BLACK]:
        for pt in [chess.PAWN, chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN]:
            current_counts[(color, pt)] = len(board.pieces(pt, color))
    
    # Standard starting counts
    starting_counts = {
        chess.PAWN: 8, chess.KNIGHT: 2, chess.BISHOP: 2, chess.ROOK: 2, chess.QUEEN: 1
    }
    
    captured = {'white': [], 'black': []} # White pieces captured by black, etc.
    
    # If white has fewer pieces than started, they are in Black's graveyard (Black captured them)
    # Wait, usually "Captured Pieces" UI shows what I have captured from the opponent.
    # So "White's Graveyard" = Black pieces captured by White.
    
    for pt in [chess.PAWN, chess.KNIGHT, chess.BISHOP, chess.ROOK, chess.QUEEN]:
        # Black pieces captured by White (missing from board)
        missing_black = starting_counts[pt] - current_counts[(chess.BLACK, pt)]
        for _ in range(missing_black):
            captured['white'].append(chess.piece_symbol(pt).upper()) # Show as uppercase
            
        # White pieces captured by Black
        missing_white = starting_counts[pt] - current_counts[(chess.WHITE, pt)]
        for _ in range(missing_white):
            captured['black'].append(chess.piece_symbol(pt).upper()) 
            
    return captured

def get_move_history():
    # Create PGN from game to get SAN moves easily, using move_stack
    san_history = []
    temp_board = chess.Board()
    for move in board.move_stack:
        san = temp_board.san(move)
        san_history.append(san)
        temp_board.push(move)
        
    return san_history

@app.route('/api/status', methods=['GET'])
def get_status():
    return jsonify({
        'fen': board.fen(),
        'turn': 'white' if board.turn == chess.WHITE else 'black',
        'in_check': board.is_check(),
        'is_game_over': board.is_game_over(),
        'result': board.result() if board.is_game_over() else None,
        'legal_moves': [move.uci() for move in board.legal_moves],
        'captured': get_captured_pieces(),
        'history': get_move_history()
    })

@app.route('/api/move', methods=['POST'])
def make_move():
    data = request.json
    move_uci = data.get('move')
    
    try:
        move = chess.Move.from_uci(move_uci)
        if move in board.legal_moves:
            board.push(move)
            return jsonify({'success': True, 'fen': board.fen()})
        else:
            return jsonify({'success': False, 'error': 'Illegal move'})
    except ValueError:
        return jsonify({'success': False, 'error': 'Invalid format'})

@app.route('/api/ai_move', methods=['POST'])
def make_ai_move():
    if board.is_game_over():
         return jsonify({'success': False, 'error': 'Game Over'})
         
    # Get difficulty from request (default to medium)
    data = request.json or {}
    difficulty = data.get('difficulty', 'medium')
    
    # Map difficulty to search depth
    depth_map = {
        'easy': 1,      # Very basic, makes obvious mistakes
        'medium': 3,    # Decent play, thinks ahead a few moves
        'hard': 5       # Strong play, deeper calculation
    }
    depth = depth_map.get(difficulty, 3)
    
    move = get_best_move(board, depth=depth)
    
    if move:
        board.push(move)
        return jsonify({'success': True, 'fen': board.fen()})
    else:
        return jsonify({'success': False, 'error': 'No move found'})

@app.route('/api/undo', methods=['POST'])
def undo_move():
    if len(board.move_stack) > 0:
        board.pop()
        return jsonify({'success': True, 'fen': board.fen()})
    else:
        return jsonify({'success': False, 'error': 'No moves to undo'})

@app.route('/api/reset', methods=['POST'])
def reset_game():
    global board
    board = chess.Board()
    return jsonify({'success': True, 'fen': board.fen()})

if __name__ == '__main__':
    print("Starting Chess Web Interface on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
