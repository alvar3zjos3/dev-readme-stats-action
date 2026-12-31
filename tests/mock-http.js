// Adaptador de transporte del motor instalado. No se envían solicitudes de red.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { appendFileSync } from "node:fs";

const fromCore = createRequire(import.meta.resolve("dev-readme-stats"));
const { default: axios } = await import(
  new URL("./index.js", pathToFileURL(fromCore.resolve("axios/package.json")))
);

axios.defaults.adapter = async (config) => {
  appendFileSync(process.env.MOCK_LOG, "request\n");
  if (process.env.MOCK_FAILURE === "timeout")
    throw new Error(process.env.PAT_1);
  if (process.env.MOCK_FAILURE === "invalid")
    return { data: "{", status: 200, config };
  if (process.env.MOCK_FAILURE === "forbidden") {
    return {
      data: { errors: [{ message: "Resource not accessible by integration" }] },
      status: 200,
      config,
    };
  }
  const empty = { totalCount: 0 };
  let data;
  if (
    config.url ===
    "https://wakatime.com/api/v1/users/dev/stats?is_including_today=true"
  ) {
    data = {
      languages: [
        {
          name: "A & <B> 🚀",
          hours: 1,
          minutes: 0,
          text: "1 hr",
          percent: 100,
        },
      ],
    };
  } else if (config.url === "https://api.github.com/graphql") {
    const { query, variables } = JSON.parse(config.data);
    if (variables.login && variables.login !== "dev")
      throw new Error("Usuario inesperado");
    if (query.includes("query History(")) {
      const range = (from, to) => {
        const contributionDays = [];
        for (let t = Date.parse(from); t <= Date.parse(to); t += 86400000) {
          contributionDays.push({
            date: new Date(t).toISOString().slice(0, 10),
            contributionCount: 1,
          });
        }
        return {
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: contributionDays.length,
              weeks: [{ contributionDays }],
            },
          },
        };
      };
      data = {
        current: range(variables.from, variables.to),
        reference: range(variables.baseFrom, variables.baseTo),
      };
    } else if (query.includes("query gistInfo")) {
      data = {
        viewer: {
          gist: {
            isPublic: true,
            files: [{ name: "ejemplo.js", size: 5, language: { name: "JS" } }],
            owner: { login: "dev" },
            description: null,
            stargazerCount: 0,
            forks: empty,
          },
        },
      };
    } else if (query.includes("query getRepo")) {
      data = {
        repository: {
          name: variables.repo,
          nameWithOwner: `dev/${variables.repo}`,
          description: null,
          isPrivate: false,
          primaryLanguage: null,
          stargazerCount: 0,
          forkCount: 0,
        },
      };
    } else if (query.includes("totalCommitContributions")) {
      data = {
        user: {
          name: "José 🚀 <dev>",
          repositoriesContributedTo: empty,
          commits: { totalCommitContributions: 0 },
          reviews: { totalPullRequestReviewContributions: 0 },
          pullRequests: empty,
          openIssues: empty,
          closedIssues: empty,
          followers: empty,
          repositories: {
            ...empty,
            items: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      };
    } else {
      data = {
        user: {
          repositories: {
            pageInfo: { hasNextPage: false, endCursor: null },
            totalCount: 1,
            items: [
              {
                name: "test",
                isArchived: false,
                isFork: false,
                stargazerCount: 1,
                languages: {
                  pageInfo: { hasNextPage: false, endCursor: null },
                  totalCount: 1,
                  items: [{ size: 20, node: { name: "A & B", color: "#123" } }],
                },
              },
            ],
          },
        },
      };
    }
  } else throw new Error("Solicitud inesperada");
  return { data: { data }, status: 200, config };
};
