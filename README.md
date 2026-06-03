# 🌌 Smart Route Finder — 3D Dijkstra Cyber-Visualizer

A high-performance, interactive 3D graph visualization tool that computes and animates Dijkstra's shortest-path algorithm in real-time. Built as a **Design and Analysis of Algorithms (DAA)** project, it separates the **algorithmic engine (Python)** from the **visualization frontend (JavaScript + Three.js)** and is ready to deploy serverlessly on Vercel.

---

## 🚀 Key Features

*   **Cyberpunk & Neon Aesthetic**: A custom styling palette using dark glassmorphism, glowing edge meshes, volumetric lighting, and animated background particles.
*   **Split Architecture**:
    *   **Backend (The Brain)**: Pure Python serverless API running Dijkstra's algorithm.
    *   **Frontend (The Skin)**: Three.js and GSAP rendering the 3D graph network and animating the execution steps.
*   **Dual-Engine Fallback**: Automatically uses the Python serverless API first. If run offline or locally (without a server), it gracefully falls back to a client-side JavaScript implementation.
*   **Cinematic Visualizations**:
    *   **Exploration Beams**: Watch the algorithm expand outwards along edges as it relaxes node weights.
    *   **Live Trace Logging**: A scrolling CLI-style log tracks every initialization, visit, edge relaxation, and path discovery.
    *   **Active Route Highlight**: Highlights the final path with pulsing light beams traveling from start to finish.
*   **Mobile-First Design**: Completely optimized for touch screens with collapsible bottom-sheet controls, 48px+ touch targets, and automatic camera zoom scaling.

---

## 📂 Project Structure

```text
DAA Project/
├── index.html          # Web UI & structural layout (Tailwind CSS, style queries)
├── app.js              # Three.js 3D scene, GSAP animations, & API connector
├── requirements.txt    # Python dependencies (none needed, uses standard library)
├── vercel.json         # Vercel routing configuration
└── api/
    └── dijkstra.py     # Dijkstra's Algorithm logic in Python (Serverless Endpoint)
```

---

## 🧠 How the Algorithm Works

### 1. The Data Structure (Graph Representation)
The city network is represented as an **undirected weighted graph** $G = (V, E)$.
*   **Vertices ($V$)**: 10 distinct neighborhoods/hubs, each having a 3D coordinate $(x, y, z)$ used to position them in the Three.js world space.
*   **Edges ($E$)**: Connections between hubs representing pathways, each assigned a numerical weight representing travel cost (distance/traffic).

### 2. Dijkstra's Algorithm Logic (`api/dijkstra.py`)
Dijkstra's algorithm finds the shortest path from a starting vertex $s$ to all other vertices.
1.  **Initialize**: Set $dist[s] = 0$, and for all other vertices $v \in V$, set $dist[v] = \infty$. Add all nodes to a priority queue sorted by distance.
2.  **Visit**: Extract the node $u$ with the minimum distance $dist[u]$.
3.  **Relaxation**: For every neighbor $v$ of $u$, calculate the potential new distance:
    $$\text{newDist} = dist[u] + \text{weight}(u, v)$$
    If $\text{newDist} < dist[v]$, then update $dist[v] = \text{newDist}$, record the predecessor of $v$ as $u$, and push the updated distance to the priority queue.
4.  **Trace Logging**: At each step (INIT, VISIT, CHECK, UPDATE, DONE), the algorithm writes a descriptive log item to a list. This step-by-step history is sent back to the frontend to feed the step-by-step visual animation.

---

## 🔗 System Architecture & Data Flow

The project implements a classic **Client-Server communication pipeline**:

```mermaid
sequenceDiagram
    participant User as User (Browser)
    participant UI as index.html / app.js
    participant API as Vercel Python API (/api/dijkstra)
    
    User->>UI: Selects Start & Destination nodes
    User->>UI: Clicks "Find Shortest Route"
    UI->>API: HTTP POST { "start": startId, "end": endId }
    Note over API: Parses graph json<br/>Computes Dijkstra<br/>Records steps
    API-->>UI: Returns JSON { path, cost, steps }
    Note over UI: Plays step-by-step animation<br/>Flashes explored edges<br/>Fades final path
    UI->>User: Displays final path & total cost
```

*Note: If the Vercel API is unreachable (e.g., when opening `index.html` directly from a folder in local offline mode), `app.js` runs a local JavaScript implementation of Dijkstra to keep the app functional.*

---

## 🎨 Visualization Breakdown

| State / Step | Visual Representation |
| :--- | :--- |
| **Idle** | Glowing cyan nodes connected by thin, dim connection lines. Ambient particles drift through the dark fog. |
| **Exploration** | An amber beam hops to the current node being **visited**. Node distances change from $\infty$ to their calculated path lengths. |
| **Relaxation** | Edge lines flash violet when the algorithm checks connection weights, and neighboring nodes pulse gently. |
| **Path Highlight** | Non-path elements dim. The final shortest route illuminates in neon cyan, green (start), and magenta (end). A white traveling pulse sweeps along the final path in a continuous loop. |

---

## 🛠️ Local Setup & Deployment

### Run Locally (Offline Mode)
1. Double-click the `index.html` file or use a simple static server like VS Code Live Server.
2. The UI will automatically run in **JS Fallback mode** (computes the algorithm directly inside the browser).

### Deploy to Vercel (Full Python API Server)
To run the Python backend, deploy the project to **Vercel** which hosts the serverless functions in `/api/`:

1. Install the Vercel CLI (or connect your GitHub repository to Vercel):
   ```bash
   npm install -g vercel
   ```
2. Run the deployment command from the project root:
   ```bash
   vercel
   ```
3. Once completed, Vercel will give you a live production link (e.g., `https://your-project.vercel.app`). The server will automatically process requests on `/api/dijkstra` using Python!
