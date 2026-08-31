# Player Compare

Build this app using the HTML files referenced below. You can hotlink the images referenced in the HTML. The attached images are screenshots of the desired screens. Here are public links to the html of the screens which you should read and use to build the app:

1. https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ6Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpZCiVodG1sXzAwMDY1ODFlYjkwY2UwMmEwMWE2MzFjZWYwM2QwZjdiEgsSBxDW3evRuQcYAZIBIgoKcHJvamVjdF9pZBIUQhIzMTQ2Njk3NTczNzc1MDI5ODY&filename=&opi=89354086
2. https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ6Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpZCiVodG1sXzAwMDY1ODFlYjhkNzI2NDcwMzMyZjg0ODlkMjVlYmEyEgsSBxDW3evRuQcYAZIBIgoKcHJvamVjdF9pZBIUQhIzMTQ2Njk3NTczNzc1MDI5ODY&filename=&opi=89354086
3. https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ6Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpZCiVodG1sXzAwMDY1ODFlYjk2NDAyYWMwOTI1ZDQ0NDIwM2MxNDMzEgsSBxDW3evRuQcYAZIBIgoKcHJvamVjdF9pZBIUQhIzMTQ2Njk3NTczNzc1MDI5ODY&filename=&opi=89354086

I have 3 HTML pages exported from Google Stitch UI design tool.

---

Now build a React/Next.js app based on these exact HTML designs. 

Requirements:

1. Use the HTML structure and styling as reference

2. Keep the exact layout, spacing, colors, fonts from these designs

3. Replace static content with dynamic data from BSD Sports API

4. Add these functionalities:

   - Player search with fuzzy matching (handles misspellings)

   - Fetch real player data from: GET https://sports.bzzoiro.com/football/api/v2/players/search/?query=NAME

   - Fetch player stats from: GET https://sports.bzzoiro.com/football/api/v2/players/{id}/stats/

   - Comparison page should let users add 2-3 players

   - Use recharts for radar charts and line charts

   - Use lucide-react for icons

5. Implement all 3 pages with navigation between them

6. Use environment variable REACT_APP_BSD_API_KEY for authentication

7. Add loading states and error handling

8. Make it fully responsive as per the design

Build this as a complete, production-ready app.

my token 573824ade596a65b71c6b7485fb4aa13ef593e1d

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://footydata.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c8cf90b6-fedd-40e1-8e36-845e1e60a5d4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
