import { createFileRoute } from "@tanstack/react-router";
import GameScreen from "../game/Game";

const TITLE = "Tales of Babylonia — Hack and Slash 3D";
const DESC = "Game arena hack-and-slash 3D bergaya anime: bentuk party 3 pahlawan termasuk Gilgamesh, hadapi gelombang musuh dan boss di arena langit.";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GameScreen,
});