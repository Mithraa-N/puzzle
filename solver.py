from collections import deque
import heapq

GOAL_STATE = ((1, 2, 3),
              (4, 5, 6),
              (7, 8, 0))

MOVES = [(-1, 0), (1, 0), (0, -1), (0, 1)]

def find_zero(state):
    for i in range(3):
        for j in range(3):
            if state[i][j] == 0:
                return i, j

def swap(state, x1, y1, x2, y2):
    state = [list(row) for row in state]
    state[x1][y1], state[x2][y2] = state[x2][y2], state[x1][y1]
    return tuple(tuple(row) for row in state)

def get_neighbors(state):
    neighbors = []
    x, y = find_zero(state)
    for dx, dy in MOVES:
        nx, ny = x + dx, y + dy
        if 0 <= nx < 3 and 0 <= ny < 3:
            neighbors.append(swap(state, x, y, nx, ny))
    return neighbors

# BFS
def bfs_8puzzle(start):
    queue = deque([(start, [])])
    visited = {start}

    while queue:
        state, path = queue.popleft()
        if state == GOAL_STATE:
            return path + [state]

        for neighbor in get_neighbors(state):
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, path + [state]))

# DFS
def dfs_8puzzle(start):
    stack = [(start, [])]
    visited = set()

    while stack:
        state, path = stack.pop()
        if state == GOAL_STATE:
            return path + [state]

        if state not in visited:
            visited.add(state)
            for neighbor in get_neighbors(state):
                stack.append((neighbor, path + [state]))

# A*
def heuristic(state):
    dist = 0
    for i in range(3):
        for j in range(3):
            val = state[i][j]
            if val != 0:
                x, y = divmod(val-1, 3)
                dist += abs(i-x) + abs(j-y)
    return dist

def astar_8puzzle(start):
    pq = []
    # (f, g, state, path)
    heapq.heappush(pq, (heuristic(start), 0, start, []))
    visited = set()

    while pq:
        f, g, state, path = heapq.heappop(pq)

        if state == GOAL_STATE:
            return path + [state]

        if state not in visited:
            visited.add(state)
            for neighbor in get_neighbors(state):
                heapq.heappush(pq,
                    (g + 1 + heuristic(neighbor), g + 1, neighbor, path + [state]))

if __name__ == "__main__":
    start_state = ((1, 2, 3), (4, 0, 6), (7, 5, 8))
    print(f"Starting A* Solver for state: {start_state}")
    solution = astar_8puzzle(start_state)
    print("Steps:", len(solution)-1)
    for step in solution:
        print(step)
