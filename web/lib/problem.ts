// The web demo's Problem. The Chrome extension sends the LeetCode page's Problem instead.
export const problem = {
  title: "Two Sum",
  statement:
    "Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target. Each input has exactly one solution, and you may not use the same element twice.",
  examples: ["nums = [2, 7, 11, 15], target = 9  →  [0, 1]", "nums = [3, 2, 4], target = 6  →  [1, 2]"],
  starter: "class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        pass\n",
};

// Terms students say that speech-to-text often mishears; used as Sarvam keyterms (≤ 50) and as a hint to Gemini.
export const DSA_TERMS = [
  "hash map", "hash set", "dictionary", "array", "string", "linked list", "stack", "queue", "heap",
  "priority queue", "tree", "binary tree", "BST", "trie", "graph", "matrix", "two pointer", "sliding window",
  "binary search", "prefix sum", "sort", "recursion", "backtracking", "greedy", "dynamic programming", "DP",
  "memoization", "BFS", "DFS", "brute force", "time complexity",
  "space complexity", "O of n", "O of n log n", "O of 1",
];

// What the coach asks when no Problem is known. The Session recognises it: it is not a Gap Question.
export const SHARE_PROBLEM = "What problem are you encountering? Please share the problem statement first so I can help.";
