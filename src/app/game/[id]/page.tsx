import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { GameLoader } from "@/components/game/GameLoader";
import { getGameUrl, getGameThumbnail } from "@/utils/r2";
import gamesData from "@/data/games.json";

type Params = Promise<{ id: string }>;

interface Game {
  id: string;
  title: string;
  description: string;
}

const allGames: Game[] = gamesData as Game[];
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://edcube.edcube.workers.dev";

/** Resolve display title and description for a game slug. */
function getGameDetails(gameId: string): { title: string; description: string } {
  const gameData = allGames.find((g) => g.id === gameId);
  const title = gameData
    ? gameData.title
    : gameId
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
  const description = gameData?.description
    ? `Play ${title} free online on EdCube! ${gameData.description}`
    : `Play ${title} free online in your browser on EdCube.`;

  return { title, description };
}

export async function generateMetadata(props: { params: Params }): Promise<Metadata> {
  const { id: gameId } = await props.params;
  const { title, description } = getGameDetails(gameId);
  const thumbnail = getGameThumbnail(gameId);
  const fullTitle = `EdCube | ${title}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/game/${gameId}`,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `/game/${gameId}`,
      type: "website",
      images: [
        {
          url: thumbnail,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [thumbnail],
    },
  };
}

export default async function GamePage(props: { params: Params }) {
  const params = await props.params;
  const gameId = params.id;

  const { title, description } = getGameDetails(gameId);
  const gameUrl = getGameUrl(gameId);
  const thumbnail = getGameThumbnail(gameId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: title,
    description,
    url: `${siteUrl}/game/${gameId}`,
    image: `${siteUrl}${thumbnail}`,
    applicationCategory: "Game",
    operatingSystem: "Any (Web Browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  // Pick 3 deterministic recommended games (excluding current) for pure rendering and stable internal linking
  const others = allGames.filter((g) => g.id !== gameId);
  const currentIndex = allGames.findIndex((g) => g.id === gameId);
  const offset = currentIndex >= 0 ? currentIndex % Math.max(others.length, 1) : 0;
  const recommended = [
    ...others.slice(offset),
    ...others.slice(0, offset),
  ].slice(0, 3);

  return (
    <div className="flex flex-col items-center px-[5%] py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GameLoader gameName={title} gameUrl={gameUrl} />

      <p className="text-muted-foreground text-center max-w-2xl mt-6 text-sm sm:text-base">
        {description}
      </p>

      {/* Recommended Games */}
      <section className="w-full max-w-[1200px] mt-24">
        <h2 className="text-2xl font-heading font-bold text-primary uppercase tracking-[3px] text-center mb-10">
          Recommended Games
        </h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6 w-full">
          {recommended.map((game) => (
            <Link
              key={game.id}
              href={`/game/${game.id}`}
              className="game-card relative rounded-2xl transition-transform duration-300 hover:-translate-y-2 no-underline"
            >
              <div className="relative w-full aspect-square bg-white/[0.03] overflow-hidden rounded-[51px] border-[3px] border-border transition-all duration-400 hover:shadow-[0_0_25px_rgba(0,255,204,0.2)]">
                <Image
                  src={getGameThumbnail(game.id)}
                  alt={game.title}
                  fill
                  sizes="(max-width: 600px) 50vw, 200px"
                  className="game-card-thumb object-cover bg-[#222]"
                  unoptimized
                />
                <div className="game-card-overlay absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80 flex items-end p-5">
                  <span className="text-primary text-lg font-semibold font-heading">
                    {game.title}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Back to Home */}
      <Link href="/home" className="mt-20 mb-5 no-underline">
        <button className="px-10 py-4 text-lg bg-transparent text-primary border-2 border-primary rounded-full font-heading uppercase tracking-wider transition-all duration-300 hover:bg-primary hover:text-background hover:shadow-[0_0_15px_rgba(0,255,204,0.4)]">
          Back to Home
        </button>
      </Link>
    </div>
  );
}
