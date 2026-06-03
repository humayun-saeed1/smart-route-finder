Act as an expert frontend engineer and algorithms specialist. I need to build "Option 1: Smart Route Finder System" from my AoA course project guidelines using pure JavaScript, Three.js, and GSAP. 

Do not use React, Vite, or Node modules. Keep it completely browser-native using CDN scripts. Separate the project into exactly two files: index.html and app.js.

### Requirements for File 1: index.html
1. Use Tailwind CSS via CDN for a sleek "Cyber-Corporate Minimalist" floating control panel overlay (deep black backgrounds, neon cyan text/borders).
2. The UI panel must have two dropdown menus (Select Start Node, Select End Node) and a prominent "Find Shortest Route" button.
3. Import Three.js and GSAP via standard cdnjs script tags.
4. Set up a full-screen dark 3D canvas scene featuring a grid plane, glowing spheres for graph vertices, and thin connecting luminous lines for edges.
5. Import and initialize the logic from app.js to handle node updates and path rendering based on user inputs.

### Requirements for File 2: app.js
1. Formally define a graph data structure representing a city layout with at least 8-10 vertices (each with custom names and x, y, z spatial coordinates) and weighted edges connecting them.
2. Implement standard Dijkstra's or BFS pathfinding logic natively in pure JavaScript. It must accept a start node and an end node, step through the graph matrix or adjacency list, and return an array containing the exact path sequence.
3. Expose a function that the index.html file can call. When the path is calculated, use GSAP to animate a bright neon beam or pulse traveling sequentially along the vertices of the winning route, illuminating the path intensely.

Make the code exceptionally clean, well-commented, and robust so it runs instantly when index.html is opened in a browser.