"""
═══════════════════════════════════════════════════════════════════════
SMART ROUTE FINDER — DIJKSTRA'S ALGORITHM (Python Backend)
───────────────────────────────────────────────────────────────────────
Serverless function deployed on Vercel.
Receives start/end node IDs, runs Dijkstra's shortest-path algorithm,
and returns the path, cost, and every exploration step for animated
visualization on the frontend.
═══════════════════════════════════════════════════════════════════════
"""

import json
import heapq
from http.server import BaseHTTPRequestHandler


# ─────────────────────────────────────────────
# 1.  GRAPH DATA STRUCTURE
#     City layout with named vertices and weighted edges
# ─────────────────────────────────────────────

VERTICES = [
    {"id": 0, "name": "Central Hub"},
    {"id": 1, "name": "Tech District"},
    {"id": 2, "name": "Harbor Bay"},
    {"id": 3, "name": "Uptown Plaza"},
    {"id": 4, "name": "Green Park"},
    {"id": 5, "name": "Sky Tower"},
    {"id": 6, "name": "Market Square"},
    {"id": 7, "name": "Data Center"},
    {"id": 8, "name": "Quantum Lab"},
    {"id": 9, "name": "Neon Strip"},
]

# Edges: (source_id, target_id, weight)
EDGES = [
    (0, 1, 4), (0, 3, 3), (0, 4, 5), (0, 6, 6),
    (1, 2, 3), (1, 5, 5), (1, 7, 4),
    (2, 7, 2), (2, 9, 4),
    (3, 5, 3), (3, 8, 4), (3, 0, 3),
    (4, 6, 3), (4, 8, 5),
    (5, 7, 6),
    (6, 9, 5),
    (7, 9, 6),
    (8, 4, 5), (8, 3, 4),
    (9, 6, 5),
]


def build_adjacency_list():
    """Build an undirected adjacency list from the edge definitions."""
    adj = {v["id"]: [] for v in VERTICES}
    for src, dst, weight in EDGES:
        adj[src].append((dst, weight))
        adj[dst].append((src, weight))  # undirected graph
    return adj


ADJACENCY_LIST = build_adjacency_list()


def get_vertex_name(vertex_id):
    """Look up the human-readable name for a vertex ID."""
    return VERTICES[vertex_id]["name"]


# ─────────────────────────────────────────────
# 2.  DIJKSTRA'S ALGORITHM
#     With step-by-step trace recording for visualization
# ─────────────────────────────────────────────

def dijkstra(start_id, end_id):
    """
    Finds the shortest path between two nodes using Dijkstra's algorithm.
    
    Uses a min-heap (priority queue) for efficient extraction of the
    minimum-distance vertex at each step.
    
    Args:
        start_id (int): The starting vertex ID.
        end_id   (int): The destination vertex ID.
    
    Returns:
        dict: {
            "path":  [int],        # Ordered list of vertex IDs on shortest path
            "cost":  int,          # Total path cost
            "steps": [dict]        # Every algorithm step for animated playback
        }
        or None if no path exists.
    """
    num_vertices = len(VERTICES)
    
    # Distance array — shortest known distance to each vertex
    dist = {v["id"]: float("inf") for v in VERTICES}
    dist[start_id] = 0
    
    # Previous vertex on the optimal path (for path reconstruction)
    prev = {v["id"]: None for v in VERTICES}
    
    # Visited set — vertices whose shortest distance is finalized
    visited = set()
    
    # Step trace — records every algorithmic decision
    steps = []
    
    # ─── STEP: Initialization ───
    steps.append({
        "type": "start",
        "node": start_id,
        "message": f"Initialize: Set dist[{get_vertex_name(start_id)}] = 0, all others = ∞"
    })
    
    # Min-heap priority queue: (distance, vertex_id)
    # Using Python's heapq for O(log n) extract-min
    priority_queue = [(0, start_id)]
    
    while priority_queue:
        # ─── Extract vertex with minimum distance ───
        current_dist, current = heapq.heappop(priority_queue)
        
        # Skip if already visited (stale entry in heap)
        if current in visited:
            continue
        
        # Mark as visited — this distance is now finalized
        visited.add(current)
        
        # ─── STEP: Visit this vertex ───
        steps.append({
            "type": "visit",
            "node": current,
            "dist": current_dist,
            "message": f"Visit: {get_vertex_name(current)} (dist = {current_dist})"
        })
        
        # ─── Check if we reached the destination ───
        if current == end_id:
            # Reconstruct path by backtracking through prev[]
            path = []
            step = end_id
            while step is not None:
                path.insert(0, step)
                step = prev[step]
            
            steps.append({
                "type": "found",
                "node": end_id,
                "message": f"Found shortest path! Cost = {dist[end_id]}"
            })
            
            return {
                "path": path,
                "cost": dist[end_id],
                "steps": steps
            }
        
        # ─── Relax all neighboring edges ───
        for neighbor, weight in ADJACENCY_LIST[current]:
            if neighbor in visited:
                continue
            
            new_dist = current_dist + weight
            old_dist = dist[neighbor]
            old_dist_display = "∞" if old_dist == float("inf") else str(old_dist)
            
            # ─── STEP: Check this edge ───
            steps.append({
                "type": "relax",
                "from": current,
                "to": neighbor,
                "weight": weight,
                "newDist": new_dist,
                "oldDist": old_dist if old_dist != float("inf") else None,
                "message": (
                    f"Check edge: {get_vertex_name(current)} → "
                    f"{get_vertex_name(neighbor)} (w={weight}), "
                    f"new={new_dist} vs old={old_dist_display}"
                )
            })
            
            # If this path is shorter, update the distance
            if new_dist < dist[neighbor]:
                dist[neighbor] = new_dist
                prev[neighbor] = current
                heapq.heappush(priority_queue, (new_dist, neighbor))
                
                # ─── STEP: Update distance ───
                steps.append({
                    "type": "update",
                    "node": neighbor,
                    "dist": new_dist,
                    "message": (
                        f"Update: dist[{get_vertex_name(neighbor)}] = "
                        f"{new_dist} (via {get_vertex_name(current)})"
                    )
                })
    
    # No path found
    return None


# ─────────────────────────────────────────────
# 3.  VERCEL SERVERLESS HANDLER
#     Handles POST /api/dijkstra
# ─────────────────────────────────────────────

class handler(BaseHTTPRequestHandler):
    """
    Vercel serverless function handler.
    
    POST /api/dijkstra
    Body: { "start": <int>, "end": <int> }
    Response: { "path": [...], "cost": <int>, "steps": [...] }
    """
    
    def do_POST(self):
        """Handle POST requests — run Dijkstra and return results."""
        try:
            # Parse request body
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length)
            data = json.loads(body)
            
            start_id = int(data.get("start", -1))
            end_id = int(data.get("end", -1))
            
            # Validate inputs
            valid_ids = {v["id"] for v in VERTICES}
            if start_id not in valid_ids or end_id not in valid_ids:
                self._send_json(400, {"error": "Invalid node ID"})
                return
            
            if start_id == end_id:
                self._send_json(400, {"error": "Start and end must differ"})
                return
            
            # Run Dijkstra's algorithm
            result = dijkstra(start_id, end_id)
            
            if result:
                self._send_json(200, result)
            else:
                self._send_json(404, {"error": "No path found"})
        
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON body"})
        except Exception as e:
            self._send_json(500, {"error": str(e)})
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests."""
        self.send_response(200)
        self._set_cors_headers()
        self.end_headers()
    
    def _send_json(self, status_code, data):
        """Send a JSON response with proper headers."""
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self._set_cors_headers()
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))
    
    def _set_cors_headers(self):
        """Set CORS headers for cross-origin requests."""
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
