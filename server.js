const express = require("express");

const app = express();

const RIOT_API_KEY = process.env.RIOT_API_KEY;
const PORT = process.env.PORT || 3000;

app.get("/riot.txt", (req, res) => {
  res.send("548e06bc-7773-4d86-b6ce-7e4dccd14250");
});

app.get("/", (req, res) => {
  res.send("API TFT online");
});

app.get("/tft/doubleup", async (req, res) => {
  try {
    const rawRiotId = req.query.riotid;

    if (!rawRiotId) {
      return res.status(400).send("Falta riotid na URL");
    }

    const riotId = decodeURIComponent(rawRiotId);
    const parts = riotId.split("#");

    if (parts.length !== 2) {
      console.log("RiotID recebido:", riotId);
      return res.status(400).send("Riot ID inválido");
    }

    const [name, tag] = parts;

    const accRes = await fetch(
      `https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`,
      {
        headers: { "X-Riot-Token": RIOT_API_KEY },
        signal: AbortSignal.timeout(15000)
      }
    );

    const accData = await accRes.json();

    if (!accRes.ok || !accData.puuid) {
      console.log("Erro conta:", accData);
      return res.status(accRes.status || 500).send("Erro ao buscar conta");
    }

    const rankRes = await fetch(
      `https://br1.api.riotgames.com/tft/league/v1/by-puuid/${accData.puuid}`,
      {
        headers: { "X-Riot-Token": RIOT_API_KEY },
        signal: AbortSignal.timeout(15000)
      }
    );

    const ranks = await rankRes.json();

    if (!rankRes.ok || !Array.isArray(ranks)) {
      console.log("Erro ranks:", ranks);
      return res.status(rankRes.status || 500).send("Erro ao buscar ranks");
    }

    const doubleUp = ranks.find(
      (r) => r.queueType === "RANKED_TFT_DOUBLE_UP"
    );

    if (!doubleUp) {
      return res.send("Sem rank em Duplas");
    }

    const wins = doubleUp.wins || 0;
    const losses = doubleUp.losses || 0;
    const totalGames = wins + losses;
    const winrate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    const resposta = `${doubleUp.tier} ${doubleUp.rank} - ${doubleUp.leaguePoints} LP | ${wins}W/${losses}L | ${winrate}% WR`;

    res.send(resposta);
  } catch (err) {
    console.log("Erro geral:", err);
    res.status(500).send("Erro geral ao consultar a API");
  }
});

app.listen(PORT, () => {
  console.log(`API rodando na porta ${PORT}`);
});