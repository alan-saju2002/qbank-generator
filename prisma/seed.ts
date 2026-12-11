import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing data...');
  await prisma.questionPaper.deleteMany();
  await prisma.question.deleteMany();
  await prisma.part.deleteMany();
  await prisma.module.deleteMany();
  await prisma.knowledgeLevel.deleteMany();
  await prisma.courseOutcome.deleteMany();
  await prisma.course.deleteMany();

  console.log('Seeding demo course: Design and Analysis of Algorithms...');

  const course = await prisma.course.create({
    data: {
      name: 'Design and Analysis of Algorithms',
      code: 'CS301',
      semester: 'Semester V',
      examDuration: '3 Hours',
      maxMarks: 100,
    },
  });

  // 1. Course Outcomes
  const cos = [
    { code: 'CO1', description: 'Analyze the asymptotic performance of algorithms using standard mathematical tools.' },
    { code: 'CO2', description: 'Design efficient algorithms using divide-and-conquer and greedy strategies.' },
    { code: 'CO3', description: 'Formulate dynamic programming solutions for complex multi-stage decision problems.' },
    { code: 'CO4', description: 'Apply graph exploration, backtracking, and branch-and-bound techniques to state space problems.' },
    { code: 'CO5', description: 'Characterize problems into complexity classes (P, NP, NP-Complete) and formulate approximation schemes.' },
  ];

  for (const co of cos) {
    await prisma.courseOutcome.create({
      data: {
        courseId: course.id,
        code: co.code,
        description: co.description,
      },
    });
  }

  // 2. Knowledge Levels with weights summing to 100%
  const kLevels = [
    { code: 'K1', name: 'Remember', weightage: 20 },
    { code: 'K2', name: 'Understand', weightage: 30 },
    { code: 'K3', name: 'Apply', weightage: 30 },
    { code: 'K4', name: 'Analyse', weightage: 20 },
  ];

  for (const kl of kLevels) {
    await prisma.knowledgeLevel.create({
      data: {
        courseId: course.id,
        code: kl.code,
        name: kl.name,
        weightage: kl.weightage,
      },
    });
  }

  // 3. Five Modules with 4 parts each and 16 questions per module (80 questions total)
  const modulesData = [
    {
      number: 1,
      title: 'Introduction to Algorithms & Asymptotic Analysis',
      coMappings: 'CO1',
      syllabusText: 'Notion of algorithm, fundamentals of algorithmic problem solving, analysis framework, worst-case, best-case, average-case running time. Asymptotic notations: Big Oh, Omega, Theta, Little oh, Little omega notations and basic efficiency classes. Recurrence relations, substitution method, recursion tree, Master theorem. Amortized analysis: aggregate method, accounting method, potential method.',
      parts: [
        {
          label: 'A',
          title: 'Algorithm Foundations & Analysis Framework',
          topics: 'Notion of algorithm, algorithmic problem solving stages, worst-case, best-case, average-case analysis.',
          questions: [
            { text: 'Define an algorithm and state the essential criteria every algorithm must satisfy.', marks: 3, k: 'K1', co: 'CO1', outline: 'Definition: Step-by-step procedure; Criteria: Input, Output, Definiteness, Finiteness, Effectiveness.' },
            { text: 'Describe the differences between worst-case, average-case, and best-case analysis of algorithms.', marks: 3, k: 'K2', co: 'CO1', outline: 'Worst-case: maximum time; Best-case: minimum time; Average-case: expected time over input distributions.' },
            { text: 'Explain the general framework for analyzing the time efficiency of non-recursive algorithms with an example.', marks: 6, k: 'K2', co: 'CO1', outline: 'Steps: decide parameter n, identify basic operation, check input dependency, set up summation, evaluate closed form.' },
            { text: 'Analyze the basic operation count and worst-case time complexity of standard Bubble Sort and Insertion Sort.', marks: 6, k: 'K4', co: 'CO1', outline: 'Set up summations for comparisons and swaps. Both show O(n^2) worst case, but Insertion Sort is adaptive O(n) best case.' },
          ],
        },
        {
          label: 'B',
          title: 'Asymptotic Notations & Efficiency Classes',
          topics: 'Big-Oh, Omega, Theta, Little-oh, Little-omega notations, properties of asymptotic bounds, limit test.',
          questions: [
            { text: 'State the formal mathematical definitions of Big-O, Big-Omega, and Big-Theta notations.', marks: 3, k: 'K1', co: 'CO1', outline: 'O(g(n)): 0 <= f(n) <= c*g(n); Omega: f(n) >= c*g(n); Theta: c1*g(n) <= f(n) <= c2*g(n) for n >= n0.' },
            { text: 'Compare Little-o with Big-O notation and Little-omega with Big-Omega notation.', marks: 3, k: 'K2', co: 'CO1', outline: 'Little-o is strict upper bound (limit -> 0); Big-O is loose upper bound (limit < infinity).' },
            { text: 'Demonstrate by applying definition: Prove that 7n^2 + 5n + 12 is in Theta(n^2) using constants c1, c2, and n0.', marks: 6, k: 'K3', co: 'CO1', outline: 'Choose c1 = 7, c2 = 24, n0 = 1. Show 7n^2 <= 7n^2 + 5n + 12 <= 24n^2 for all n >= 1.' },
            { text: 'Analyze the ordering of the following standard efficiency classes from lowest to highest asymptotic growth rate: n!, 2^n, n^3, n log n, log n, sqrt(n).', marks: 6, k: 'K4', co: 'CO1', outline: 'Derive order: log n < sqrt(n) < n log n < n^3 < 2^n < n!. Provide limit comparisons.' },
          ],
        },
        {
          label: 'C',
          title: 'Recurrence Relations & Master Theorem',
          topics: 'Recurrence solving methods: substitution method, recursion tree method, Master theorem and limitations.',
          questions: [
            { text: 'State the three master cases of the Master Theorem for divide-and-conquer recurrences.', marks: 3, k: 'K1', co: 'CO1', outline: 'T(n) = aT(n/b) + f(n): Case 1: f(n) = O(n^(log_b(a)-eps)); Case 2: f(n) = Theta(n^(log_b a)); Case 3: f(n) = Omega(n^(log_b(a)+eps)).' },
            { text: 'Explain the conditions under which the standard Master Theorem cannot be directly applied.', marks: 3, k: 'K2', co: 'CO1', outline: 'When a is not constant, f(n) is not polynomial, or the gap between f(n) and n^(log_b a) is non-polynomial (e.g. 1/log n).' },
            { text: 'Solve the recurrence T(n) = 4T(n/2) + n^2 using the Master Theorem and verify with a recursion tree.', marks: 6, k: 'K3', co: 'CO1', outline: 'a=4, b=2 => n^(log_2 4) = n^2. f(n) = n^2 = Theta(n^2). Falls into Case 2. Solution: T(n) = Theta(n^2 log n).' },
            { text: 'Analyze the solution of T(n) = 2T(n/2) + n log n using recursion tree analysis and determine its tight bound.', marks: 6, k: 'K4', co: 'CO1', outline: 'Work at level i is n log(n/2^i). Sum over log n levels yields Theta(n log^2 n).' },
          ],
        },
        {
          label: 'D',
          title: 'Amortized Analysis Methods',
          topics: 'Amortized analysis concepts, aggregate method, accounting (banker\'s) method, potential (physicist\'s) method.',
          questions: [
            { text: 'Define amortized complexity and explain how it differs from average-case complexity.', marks: 3, k: 'K1', co: 'CO1', outline: 'Amortized time guarantees average performance per operation over any worst-case sequence without probability assumptions.' },
            { text: 'Explain the core idea of the accounting method (banker\'s method) in amortized analysis.', marks: 3, k: 'K2', co: 'CO1', outline: 'Assign amortized charges: operations charged more than actual cost store credit to pay for later expensive operations.' },
            { text: 'Apply the aggregate method to analyze the amortized cost per operation of a k-bit binary counter starting from 0.', marks: 6, k: 'K3', co: 'CO1', outline: 'Bit i flips n/2^i times. Total flips < 2n. Amortized cost per increment is O(1).' },
            { text: 'Analyze dynamic array resizing (doubling strategy) using the potential method and prove that append has O(1) amortized time.', marks: 6, k: 'K4', co: 'CO1', outline: 'Define potential function Phi = 2*size - capacity. Show Delta Phi + actual cost <= 3 for all operations.' },
          ],
        },
      ],
    },
    {
      number: 2,
      title: 'Divide-and-Conquer & Greedy Techniques',
      coMappings: 'CO2',
      syllabusText: 'Divide and conquer paradigm, Merge sort, Quick sort, selection problem, Strassen matrix multiplication. Greedy strategy: elements of greedy choice property, optimal substructure. Fractional knapsack problem, Huffman codes, Job sequencing with deadlines, Minimum spanning tree: Prim and Kruskal algorithms with disjoint sets.',
      parts: [
        {
          label: 'A',
          title: 'Divide-and-Conquer: Sorting & Selection',
          topics: 'Divide-and-conquer strategy, Merge Sort, Quick Sort (best, worst, average cases), QuickSelect algorithm.',
          questions: [
            { text: 'List the three steps of the divide-and-conquer algorithmic design paradigm.', marks: 3, k: 'K1', co: 'CO2', outline: '1. Divide into subproblems; 2. Conquer subproblems recursively; 3. Combine solutions.' },
            { text: 'Describe why standard Quick Sort exhibits O(n^2) worst-case time complexity.', marks: 3, k: 'K2', co: 'CO2', outline: 'Occurs when the chosen pivot is always the extreme (minimum or maximum) element, producing unbalanced (n-1, 0) splits.' },
            { text: 'Apply the QuickSelect algorithm to find the 4th smallest element in an unsorted array [12, 3, 5, 7, 4, 19, 26].', marks: 6, k: 'K3', co: 'CO2', outline: 'Trace partitioning with chosen pivot, eliminate unused partition, narrow down to the 4th element (7).' },
            { text: 'Analyze the recurrence and space-time trade-offs between Merge Sort and in-place Quick Sort.', marks: 6, k: 'K4', co: 'CO2', outline: 'Merge Sort: O(n log n) guaranteed, O(n) auxiliary space. Quick Sort: O(1) auxiliary space, O(n log n) expected, O(n^2) worst.' },
          ],
        },
        {
          label: 'B',
          title: 'Matrix Multiplication & Geometric Divide-and-Conquer',
          topics: 'Strassen\'s matrix multiplication algorithm, recurrence analysis, Closest Pair of Points problem.',
          questions: [
            { text: 'State the number of scalar multiplications used by Strassen\'s algorithm compared to standard multiplication.', marks: 3, k: 'K1', co: 'CO2', outline: 'Strassen uses 7 multiplications (instead of 8), reducing recurrence to T(n) = 7T(n/2) + O(n^2).' },
            { text: 'Explain the divide-and-conquer approach for the Closest Pair of Points problem in a 2D plane.', marks: 3, k: 'K2', co: 'CO2', outline: 'Divide by vertical median line, recursively find min distance delta in left and right halves, inspect 2*delta strip.' },
            { text: 'Compute the time complexity of Strassen\'s matrix multiplication by solving its recurrence relation.', marks: 6, k: 'K3', co: 'CO2', outline: 'T(n) = 7T(n/2) + O(n^2). Using Master theorem: log_2 7 ~= 2.807, giving O(n^2.807).' },
            { text: 'Analyze why checking at most 7-8 neighboring points in the vertical strip is sufficient in the Closest Pair algorithm.', marks: 6, k: 'K4', co: 'CO2', outline: 'By geometric packing argument, each half-strip of delta x 2delta can contain at most 4 points with mutual distance >= delta.' },
          ],
        },
        {
          label: 'C',
          title: 'Greedy Foundations: Knapsack & Huffman Coding',
          topics: 'Greedy-choice property, optimal substructure, Fractional Knapsack, Huffman encoding algorithm.',
          questions: [
            { text: 'Define the greedy-choice property and optimal substructure property.', marks: 3, k: 'K1', co: 'CO2', outline: 'Greedy-choice: globally optimal solution obtained by local optimal choices. Optimal substructure: optimal solution contains optimal sub-solutions.' },
            { text: 'Explain why the greedy approach works for Fractional Knapsack but fails for 0/1 Knapsack.', marks: 3, k: 'K2', co: 'CO2', outline: 'Fractional allows partial item inclusion based on value/weight ratio; 0/1 requires exact discrete capacity matching.' },
            { text: 'Apply Huffman coding to construct an optimal prefix tree for characters with frequencies: A:45, B:13, C:12, D:16, E:9, F:5.', marks: 6, k: 'K3', co: 'CO2', outline: 'Combine least frequencies repeatedly into priority queue, build binary tree, assign 0/1 codewords, compute average code length.' },
            { text: 'Analyze the optimality of Huffman coding and prove that no prefix code can have smaller expected length.', marks: 6, k: 'K4', co: 'CO2', outline: 'Prove via exchange argument that least two frequent characters must be sibling leaves at maximum depth.' },
          ],
        },
        {
          label: 'D',
          title: 'Minimum Spanning Trees & Disjoint Sets',
          topics: 'Prim\'s algorithm, Kruskal\'s algorithm, Cut and Cycle properties, Disjoint Set Union (Union-Find) with path compression.',
          questions: [
            { text: 'State the Cut Property and Cycle Property used in proving minimum spanning tree algorithms.', marks: 3, k: 'K1', co: 'CO2', outline: 'Cut property: light edge crossing any cut belongs to MST. Cycle property: most expensive edge on any cycle cannot belong to unique MST.' },
            { text: 'Describe how Disjoint-Set Union (Union-Find) with rank and path compression achieves near-constant time.', marks: 3, k: 'K2', co: 'CO2', outline: 'Union by rank keeps trees shallow; path compression flattens paths during find, yielding alpha(n) inverse Ackermann complexity.' },
            { text: 'Execute Kruskal\'s algorithm step-by-step on a 6-node weighted graph to determine the Minimum Spanning Tree.', marks: 6, k: 'K3', co: 'CO2', outline: 'Sort edges by ascending weight, iterate and select edge if endpoints are in different disjoint sets, avoid cycles.' },
            { text: 'Analyze and compare the time complexities of Prim\'s algorithm using an adjacency matrix vs a binary heap vs a Fibonacci heap.', marks: 6, k: 'K4', co: 'CO2', outline: 'Matrix: O(V^2); Binary heap: O(E log V); Fibonacci heap: O(E + V log V). Discuss optimal graph density domains.' },
          ],
        },
      ],
    },
    {
      number: 3,
      title: 'Dynamic Programming',
      coMappings: 'CO3',
      syllabusText: 'Dynamic programming principles: memoization vs tabulation. 0/1 Knapsack problem, Matrix chain multiplication, Longest common subsequence (LCS), Optimal binary search trees. Shortest paths: Bellman-Ford algorithm with negative cycles, Floyd-Warshall all-pairs shortest paths, transitive closure.',
      parts: [
        {
          label: 'A',
          title: 'DP Principles & 0/1 Knapsack',
          topics: 'Overlapping subproblems, Memoization (top-down) vs Tabulation (bottom-up), 0/1 Knapsack recurrence and table construction.',
          questions: [
            { text: 'Define overlapping subproblems and distinguish top-down memoization from bottom-up tabulation.', marks: 3, k: 'K1', co: 'CO3', outline: 'Memoization caches recursive call results; tabulation fills an iterative DP table from base cases upward.' },
            { text: 'Explain the state transition equation for the 0/1 Knapsack problem with n items and capacity W.', marks: 3, k: 'K2', co: 'CO3', outline: 'K[i, w] = max(K[i-1, w], K[i-1, w-w_i] + v_i) if w_i <= w else K[i-1, w].' },
            { text: 'Apply dynamic programming to solve a 0/1 knapsack instance with capacity W=7, items with weights [2, 3, 4, 5] and values [3, 4, 5, 8].', marks: 6, k: 'K3', co: 'CO3', outline: 'Construct 4x8 table, fill entries iteratively, trace back selected items to identify optimal subset.' },
            { text: 'Analyze why the 0/1 Knapsack dynamic programming algorithm runs in pseudo-polynomial time O(nW).', marks: 6, k: 'K4', co: 'CO3', outline: 'Input size depends on log W bits, so W is exponential in input length; explain implications for NP-hardness.' },
          ],
        },
        {
          label: 'B',
          title: 'Matrix Chain Multiplication',
          topics: 'Matrix Chain Multiplication problem, parenthesization counting (Catalan numbers), DP table recurrence, optimal parenthesization.',
          questions: [
            { text: 'State the recurrence relation for the minimum scalar multiplications in Matrix Chain Multiplication.', marks: 3, k: 'K1', co: 'CO3', outline: 'm[i,j] = min_{i<=k<j} {m[i,k] + m[k+1,j] + p_{i-1}*p_k*p_j} with m[i,i] = 0.' },
            { text: 'Explain why brute-force evaluation of matrix chain parenthesizations takes exponential time.', marks: 3, k: 'K2', co: 'CO3', outline: 'Number of parenthesizations is given by the Catalan number C_{n-1} = Omega(4^n / n^(3/2)), which grows exponentially.' },
            { text: 'Compute the optimal parenthesization for 4 matrices with dimensions 10x30, 30x5, 5x60, and 60x10.', marks: 6, k: 'K3', co: 'CO3', outline: 'Fill upper-triangular m[i,j] and split s[i,j] tables by chain length L=2,3,4. Output optimal parenthesization.' },
            { text: 'Analyze the time and space complexity of the matrix chain multiplication dynamic programming algorithm.', marks: 6, k: 'K4', co: 'CO3', outline: 'O(n^2) states, each taking O(n) loop steps -> O(n^3) time and O(n^2) space.' },
          ],
        },
        {
          label: 'C',
          title: 'Longest Common Subsequence & Edit Distance',
          topics: 'Longest Common Subsequence (LCS) formulation, DP table, back-tracking solution, Edit Distance (Levenshtein).',
          questions: [
            { text: 'State the recurrence relation for finding the length of the Longest Common Subsequence of strings X and Y.', marks: 3, k: 'K1', co: 'CO3', outline: 'c[i,j] = c[i-1,j-1] + 1 if X[i]==Y[j]; else max(c[i-1,j], c[i,j-1]).' },
            { text: 'Explain how to reconstruct the actual LCS string from the completed dynamic programming table.', marks: 3, k: 'K2', co: 'CO3', outline: 'Start from (m,n), trace diagonal arrows when characters match, or move in direction of larger adjacent cell.' },
            { text: 'Apply dynamic programming to find the LCS and its length for strings X = "BACDB" and Y = "BDCB".', marks: 6, k: 'K3', co: 'CO3', outline: 'Fill 5x4 matrix, determine length = 3, trace solution string "BCB".' },
            { text: 'Analyze how the LCS formulation is adapted to compute the Levenshtein Edit Distance with insertion, deletion, and substitution.', marks: 6, k: 'K4', co: 'CO3', outline: 'Derive cost recurrence min(insert, delete, replace), compare boundary conditions, and show O(mn) time.' },
          ],
        },
        {
          label: 'D',
          title: 'Shortest Paths: Bellman-Ford & Floyd-Warshall',
          topics: 'Single-source shortest path with negative weights, Bellman-Ford, negative cycle detection, Floyd-Warshall all-pairs.',
          questions: [
            { text: 'Define a negative-weight cycle in a graph and explain its impact on shortest paths.', marks: 3, k: 'K1', co: 'CO3', outline: 'Cycle whose total weight < 0; shortest path between affected nodes is undefined (-infinity).' },
            { text: 'Describe the relaxation step in Bellman-Ford algorithm and how negative cycles are detected.', marks: 3, k: 'K2', co: 'CO3', outline: 'Relax all E edges V-1 times. A V-th iteration that successfully relaxes any edge signals a negative cycle.' },
            { text: 'Execute the Floyd-Warshall algorithm on a 4-vertex directed graph and show intermediate distance matrices D(0), D(1), D(2).', marks: 6, k: 'K3', co: 'CO3', outline: 'Use D(k)[i,j] = min(D(k-1)[i,j], D(k-1)[i,k] + D(k-1)[k,j]), iteratively update matrices.' },
            { text: 'Analyze the structural differences, time complexities, and optimal use-cases between Bellman-Ford, Dijkstra, and Floyd-Warshall.', marks: 6, k: 'K4', co: 'CO3', outline: 'Bellman-Ford: O(VE) for negative weights; Dijkstra: O(E log V) non-negative; Floyd-Warshall: O(V^3) all-pairs.' },
          ],
        },
      ],
    },
    {
      number: 4,
      title: 'Graph Algorithms & Backtracking',
      coMappings: 'CO4',
      syllabusText: 'Graph search: Depth First Search (DFS), Breadth First Search (BFS), topological sort, strongly connected components (Kosaraju). Backtracking strategy: state space tree, N-Queens problem, Sum of Subsets, Graph coloring, Hamiltonian circuits. Branch and Bound: FIFO and LC branch-and-bound, 15-puzzle, Traveling Salesperson Problem (TSP).',
      parts: [
        {
          label: 'A',
          title: 'Graph Search & Topological Sorting',
          topics: 'DFS and BFS traversals, edge classifications (tree, back, cross, forward), Topological Sort (Kahn\'s & DFS-based).',
          questions: [
            { text: 'Define the four types of edges encountered in a DFS traversal of a directed graph.', marks: 3, k: 'K1', co: 'CO4', outline: 'Tree edges, Back edges (indicate cycles), Forward edges, Cross edges.' },
            { text: 'Explain how Depth-First Search is used to detect directed cycles in a graph.', marks: 3, k: 'K2', co: 'CO4', outline: 'Track active recursion stack (gray vertices). Encountering a gray vertex represents a back-edge and a cycle.' },
            { text: 'Apply Kahn\'s algorithm (in-degree based BFS) to find a topological ordering of tasks in a directed acyclic graph.', marks: 6, k: 'K3', co: 'CO4', outline: 'Compute in-degrees, queue nodes with 0 in-degree, dequeue and decrement neighbors, record order.' },
            { text: 'Analyze Kosaraju\'s two-pass DFS algorithm for computing Strongly Connected Components (SCCs) in O(V + E) time.', marks: 6, k: 'K4', co: 'CO4', outline: 'First DFS computes finish times on G; reverse graph G^T; second DFS in reverse finish time order yields SCCs.' },
          ],
        },
        {
          label: 'B',
          title: 'Backtracking Strategy & N-Queens Problem',
          topics: 'Backtracking framework, state-space tree, bounding functions, N-Queens formulation and pruning.',
          questions: [
            { text: 'Define backtracking and describe how a bounding function prunes the state-space tree.', marks: 3, k: 'K1', co: 'CO4', outline: 'Systematic depth-first search of solutions; bounding functions prune subtrees that cannot yield feasible solutions.' },
            { text: 'Explain the safety check required to place a queen at row k, column c without conflict in N-Queens.', marks: 3, k: 'K2', co: 'CO4', outline: 'Check same column conflict (col[i] == col[k]) and diagonal conflicts (|col[i] - col[k]| == |i - k|).' },
            { text: 'Apply backtracking to find the complete solution for the 4-Queens problem on a 4x4 chessboard.', marks: 6, k: 'K3', co: 'CO4', outline: 'Draw state-space tree, show dead ends, trace solution [2, 4, 1, 3] or [3, 1, 4, 2].' },
            { text: 'Analyze the worst-case time complexity of the N-Queens problem and evaluate methods to optimize search ordering.', marks: 6, k: 'K4', co: 'CO4', outline: 'O(N!) worst case; heuristic methods include min-conflicts, MRV, and bitwise row/diagonal mask optimizations.' },
          ],
        },
        {
          label: 'C',
          title: 'Subset Sum & Graph Coloring',
          topics: 'Sum of Subsets problem, m-Coloring problem, chromatic number, state space formulation.',
          questions: [
            { text: 'Define the Chromatic Number of a graph and the m-coloring problem.', marks: 3, k: 'K1', co: 'CO4', outline: 'Chromatic number is smallest number of colors needed such that no adjacent vertices share a color.' },
            { text: 'Describe the bounding function used in the Sum of Subsets backtracking algorithm.', marks: 3, k: 'K2', co: 'CO4', outline: 'Prune if current sum > target, or if current sum + remaining elements sum < target.' },
            { text: 'Apply backtracking to determine all subsets of S = {3, 5, 6, 7} that sum exactly to target M = 15.', marks: 6, k: 'K3', co: 'CO4', outline: 'Sort set, generate binary inclusion/exclusion tree, prune using bounding conditions, output {3, 5, 7}.' },
            { text: 'Analyze how the m-Coloring problem can be modeled as a constraint satisfaction problem with forward checking.', marks: 6, k: 'K4', co: 'CO4', outline: 'Define variables (vertices), domain (1..m), binary constraints; discuss forward checking to prune neighbor domains.' },
          ],
        },
        {
          label: 'D',
          title: 'Branch-and-Bound: TSP & Puzzle Solving',
          topics: 'Branch and Bound principles, FIFO vs Least Cost (LC) search, 15-puzzle, Traveling Salesperson Problem (TSP) with reduced cost matrices.',
          questions: [
            { text: 'Define the difference between Backtracking and Branch-and-Bound design strategies.', marks: 3, k: 'K1', co: 'CO4', outline: 'Backtracking uses DFS for decision/constraint problems; Branch-and-Bound uses BFS/LCFS with lower/upper bounds for optimization.' },
            { text: 'Explain the concept of a Reduced Cost Matrix in the Branch-and-Bound solution for TSP.', marks: 3, k: 'K2', co: 'CO4', outline: 'Subtract min row element from each row and min col from each col; sum of subtracted values forms a lower bound.' },
            { text: 'Calculate the lower bound of a 4-city TSP problem from an initial 4x4 cost matrix using matrix row and column reduction.', marks: 6, k: 'K3', co: 'CO4', outline: 'Perform row reduction, col reduction, compute sum of reductions as root lower bound.' },
            { text: 'Analyze the Least-Cost Branch-and-Bound algorithm for the 15-puzzle using Manhattan distance heuristic.', marks: 6, k: 'K4', co: 'CO4', outline: 'Evaluate heuristic c(x) = f(x) + g(x); prove admissibility of Manhattan distance and compare against Hamming distance.' },
          ],
        },
      ],
    },
    {
      number: 5,
      title: 'Complexity Classes & Approximation Algorithms',
      coMappings: 'CO5',
      syllabusText: 'Tractable and intractable problems, deterministic vs non-deterministic algorithms. Complexity classes: P, NP, NP-Complete, and NP-Hard. Reducibility, Cook-Levin theorem, proving NP-Completeness (3-SAT to Vertex Cover). Approximation algorithms: approximation ratio, performance guarantees. 2-approximation for Vertex Cover, TSP with triangle inequality, Set Cover greedy approximation.',
      parts: [
        {
          label: 'A',
          title: 'Tractability & Classes P and NP',
          topics: 'Polynomial time algorithms, tractable vs intractable problems, non-deterministic Turing machines, classes P and NP.',
          questions: [
            { text: 'Define class P and class NP in the context of formal language and problem complexity.', marks: 3, k: 'K1', co: 'CO5', outline: 'P: problems solvable in polynomial time by a deterministic TM; NP: problems verifiable in polynomial time by a certificate.' },
            { text: 'Explain why verification of a solution is often asymptotically faster than finding the solution.', marks: 3, k: 'K2', co: 'CO5', outline: 'Finding may require searching exponential state spaces; verification merely checks candidate solution validity in polynomial steps.' },
            { text: 'Demonstrate that the Hamiltonian Cycle decision problem is in class NP by constructing a polynomial-time verifier.', marks: 6, k: 'K3', co: 'CO5', outline: 'Certificate is permutation of V vertices. Verifier checks V edges exist in G and all vertices are visited once in O(V) time.' },
            { text: 'Analyze the theoretical implications to cryptography and mathematics if P were proven equal to NP.', marks: 6, k: 'K4', co: 'CO5', outline: 'Public-key cryptography (RSA, ECC) collapses, optimization becomes tractable, automated theorem proving succeeds.' },
          ],
        },
        {
          label: 'B',
          title: 'NP-Completeness & Reductions',
          topics: 'NP-Hard vs NP-Complete, Cook-Levin theorem, polynomial-time reductions, step-by-step reduction proof.',
          questions: [
            { text: 'Define polynomial-time reduction (Karp reduction) between two problems A and B.', marks: 3, k: 'K1', co: 'CO5', outline: 'A <=_p B: there exists polynomial-time function f such that x in A iff f(x) in B.' },
            { text: 'Explain the significance of the Cook-Levin Theorem in computational complexity theory.', marks: 3, k: 'K2', co: 'CO5', outline: 'Proved Boolean Satisfiability (SAT) is NP-Complete by encoding any non-deterministic polynomial TM computation as a CNF formula.' },
            { text: 'Apply the standard reduction technique to prove that the Vertex Cover problem is NP-Complete given that 3-SAT is NP-Complete.', marks: 6, k: 'K3', co: 'CO5', outline: 'Construct variable gadgets (pairs of literal nodes) and clause gadgets (triangles), set target k = n + 2m, verify equivalence.' },
            { text: 'Analyze the formal requirements needed to prove that a newly proposed problem X is NP-Complete.', marks: 6, k: 'K4', co: 'CO5', outline: '1. Prove X in NP; 2. Choose known NP-Complete problem Y; 3. Construct polynomial reduction Y <=_p X; 4. Prove correctness.' },
          ],
        },
        {
          label: 'C',
          title: 'Approximation Algorithms: Vertex Cover & TSP',
          topics: 'Approximation ratio rho(n), 2-approximation for Vertex Cover using maximal matching, Metric TSP 2-approximation.',
          questions: [
            { text: 'Define the approximation ratio of an algorithm for a minimization problem.', marks: 3, k: 'K1', co: 'CO5', outline: 'rho = max_{inputs} (Algorithm_Cost / Optimal_Cost) >= 1. Measures worst-case multiplicative factor.' },
            { text: 'Describe the 2-approximation algorithm for Vertex Cover based on maximal matching.', marks: 3, k: 'K2', co: 'CO5', outline: 'Pick an arbitrary edge (u, v), add both u and v to cover, remove all incident edges, repeat until no edges remain.' },
            { text: 'Apply the 2-approximation algorithm for Metric TSP (using Minimum Spanning Tree and preorder walk) to a 5-city graph.', marks: 6, k: 'K3', co: 'CO5', outline: 'Compute MST, duplicate edges to form Eulerian tour, perform shortcut preorder walk using triangle inequality, bound <= 2*OPT.' },
            { text: 'Analyze and prove why the maximal matching algorithm for Vertex Cover guarantees an approximation ratio of at most 2.', marks: 6, k: 'K4', co: 'CO5', outline: 'If M is maximal matching, size of cover = 2*|M|. Any valid vertex cover must pick at least 1 vertex from each edge in M, so OPT >= |M|.' },
          ],
        },
        {
          label: 'D',
          title: 'Greedy Approximations & Inapproximability',
          topics: 'Greedy Set Cover algorithm, harmonic bound H_n, Christofides algorithm (1.5-approximation), Inapproximability results.',
          questions: [
            { text: 'State Christofides algorithm\'s approximation guarantee for Metric TSP and its running time.', marks: 3, k: 'K1', co: 'CO5', outline: '1.5-approximation ratio (3/2 OPT) in O(V^3) time using MST and minimum weight perfect matching on odd-degree vertices.' },
            { text: 'Explain how the greedy heuristic operates for the Set Cover problem.', marks: 3, k: 'K2', co: 'CO5', outline: 'At each step, greedily select the subset that covers the greatest number of currently uncovered elements.' },
            { text: 'Apply the greedy Set Cover algorithm to cover universe U = {1, 2, 3, 4, 5, 6} with subsets S1={1,2}, S2={2,3,4}, S3={4,5,6}, S4={1,5}.', marks: 6, k: 'K3', co: 'CO5', outline: 'Trace selections: S2 covers 3, then S3 covers remaining {5,6}, then S1 or S4 covers {1}. Output selected subsets.' },
            { text: 'Analyze the approximation ratio of Greedy Set Cover and prove it achieves an H_n (approx ln n) factor bound.', marks: 6, k: 'K4', co: 'CO5', outline: 'Use price attribution per uncovered element; show each element costs <= OPT / |remaining|, sum yields H_d <= ln n + 1.' },
          ],
        },
      ],
    },
  ];

  let totalQuestionsCount = 0;

  for (const modData of modulesData) {
    const module = await prisma.module.create({
      data: {
        courseId: course.id,
        number: modData.number,
        title: modData.title,
        syllabusText: modData.syllabusText,
        coMappings: modData.coMappings,
      },
    });

    for (let pIdx = 0; pIdx < modData.parts.length; pIdx++) {
      const partData = modData.parts[pIdx];
      const part = await prisma.part.create({
        data: {
          moduleId: module.id,
          label: partData.label,
          title: partData.title,
          topics: partData.topics,
          order: pIdx + 1,
        },
      });

      for (const qData of partData.questions) {
        await prisma.question.create({
          data: {
            courseId: course.id,
            moduleId: module.id,
            partId: part.id,
            partLabel: partData.label,
            text: qData.text,
            marks: qData.marks,
            co: qData.co,
            knowledgeLevel: qData.k,
            status: 'approved',
            source: 'AI',
            answerOutline: qData.outline,
          },
        });
        totalQuestionsCount++;
      }
    }
  }

  console.log(`Seeding completed successfully! Course ID: ${course.id}`);
  console.log(`Created 5 modules, 20 parts, and ${totalQuestionsCount} approved questions.`);
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

