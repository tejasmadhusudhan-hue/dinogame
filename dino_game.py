import time
import random
import msvcrt

def main():
    print("Welcome to Dinosaur Game!")
    print("Press SPACE to jump over obstacles. Avoid the X's!")

    dino_pos = 0  # 0 = on ground, 1 = jumping
    obstacles = []
    score = 0
    game_over = False

    while not game_over:
        # Generate new obstacles randomly
        if random.random() < 0.05:  # 5% chance each frame
            obstacles.append(20)  # Start at position 20

        # Move obstacles left
        obstacles = [pos - 1 for pos in obstacles if pos > 0]

        # Check for collision
        for obs in obstacles:
            if obs == 2 and dino_pos == 0:  # Dino is at position 2 when on ground
                game_over = True

        # Clear screen (simple way)
        print("\n" * 20)

        # Draw dino
        dino_display = "^" if dino_pos == 1 else "O"
        print(f"Dino: {dino_display}")

        # Draw ground and obstacles
        ground = ""
        for i in range(20):
            if i in obstacles:
                ground += "X"
            else:
                ground += "-"
        print(f"Ground: {ground}")

        print(f"Score: {score}")

        # Handle input
        if msvcrt.kbhit():
            key = msvcrt.getch()
            if key == b' ':  # Space key
                dino_pos = 1  # Jump
            else:
                dino_pos = 0  # Stay on ground
        else:
            dino_pos = 0  # No key pressed, stay on ground

        score += 1
        time.sleep(0.2)  # Control game speed

    print(f"\nGame Over! Final Score: {score}")
    print("Press any key to exit...")
    msvcrt.getch()

if __name__ == "__main__":
    main()
