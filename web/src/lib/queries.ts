import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  circuitRecords,
  circuits,
  constructorCareerStats,
  constructorLineageMembers,
  constructorLineages,
  constructors,
  countries,
  driverCareerStats,
  drivers,
  driverSeasonStats,
  fastestLaps,
  grandPrix,
  laps,
  pitStops,
  qualifyingResults,
  raceResults,
  races,
  seasonConstructorStandings,
  seasonDriverStandings,
  seasons,
  sessionWeather,
  sprintResults,
  stints,
  teammateH2h,
  telemetryAssets,
} from "@/db/schema";
import { toNum } from "./format";
import { orientTeammateH2H, type OrientedTeammateH2H } from "./h2h";

export interface SearchResults {
  drivers: Array<{ id: string; slug: string; name: string; nationality: string | null }>;
  constructors: Array<{ id: string; slug: string; name: string }>;
  circuits: Array<{ id: string; slug: string; name: string; placeName: string }>;
  seasons: Array<{ year: number }>;
  grandPrix: Array<{ id: string; name: string; latestYear: number | null; latestRound: number | null }>;
}

export async function searchAll(rawQuery: string): Promise<SearchResults> {
  const q = rawQuery.trim();
  if (!q) {
    return { drivers: [], constructors: [], circuits: [], seasons: [], grandPrix: [] };
  }
  const pattern = `%${q}%`;
  const yearNum = /^\d{4}$/.test(q) ? Number(q) : null;

  const [driverRows, constructorRows, circuitRows, seasonRows, gpRows] =
    await Promise.all([
      db
        .select({
          id: drivers.id,
          slug: drivers.slug,
          name: drivers.name,
          nationality: countries.name,
        })
        .from(drivers)
        .leftJoin(countries, eq(drivers.nationalityCountryId, countries.id))
        .where(
          or(
            ilike(drivers.name, pattern),
            ilike(drivers.fullName, pattern),
            ilike(drivers.abbreviation, pattern),
          ),
        )
        .orderBy(asc(drivers.name))
        .limit(5),

      db
        .select({
          id: constructors.id,
          slug: constructors.slug,
          name: constructors.name,
        })
        .from(constructors)
        .where(
          or(
            ilike(constructors.name, pattern),
            ilike(constructors.fullName, pattern),
          ),
        )
        .orderBy(asc(constructors.name))
        .limit(5),

      db
        .select({
          id: circuits.id,
          slug: circuits.slug,
          name: circuits.name,
          placeName: circuits.placeName,
        })
        .from(circuits)
        .where(
          or(
            ilike(circuits.name, pattern),
            ilike(circuits.fullName, pattern),
            ilike(circuits.placeName, pattern),
          ),
        )
        .orderBy(asc(circuits.name))
        .limit(5),

      yearNum !== null
        ? db
            .select({ year: seasons.year })
            .from(seasons)
            .where(eq(seasons.year, yearNum))
            .limit(3)
        : Promise.resolve([]),

      db
        .select({
          id: grandPrix.id,
          name: grandPrix.name,
          latestYear: sql<number | null>`MAX(${races.year})`,
          latestRound: sql<number | null>`(ARRAY_AGG(${races.round} ORDER BY ${races.year} DESC, ${races.round} DESC))[1]`,
        })
        .from(grandPrix)
        .leftJoin(races, eq(races.grandPrixId, grandPrix.id))
        .where(
          or(
            ilike(grandPrix.name, pattern),
            ilike(grandPrix.shortName, pattern),
          ),
        )
        .groupBy(grandPrix.id, grandPrix.name)
        .orderBy(asc(grandPrix.name))
        .limit(5),
    ]);

  return {
    drivers: driverRows,
    constructors: constructorRows,
    circuits: circuitRows,
    seasons: seasonRows,
    grandPrix: gpRows,
  };
}

export async function getHomeDashboardData() {
  // Find latest year that actually has race results (so pre-season calendar years don't show empty standings)
  const latestWithResults = await db
    .select({ year: races.year })
    .from(races)
    .innerJoin(raceResults, eq(raceResults.raceId, races.id))
    .orderBy(desc(races.year))
    .limit(1);

  const latestYear = latestWithResults[0]?.year ?? 2026;

  const [
    driverStandings,
    constructorStandings,
    recentRaces,
    topWins,
    topPoles,
    topChampionships,
    topStarts,
  ] = await Promise.all([
    db
      .select({
        positionNumber: seasonDriverStandings.positionNumber,
        positionText: seasonDriverStandings.positionText,
        points: seasonDriverStandings.points,
        championshipWon: seasonDriverStandings.championshipWon,
        driverId: drivers.id,
        driverSlug: drivers.slug,
        driverName: drivers.name,
      })
      .from(seasonDriverStandings)
      .innerJoin(drivers, eq(seasonDriverStandings.driverId, drivers.id))
      .where(eq(seasonDriverStandings.year, latestYear))
      .orderBy(asc(seasonDriverStandings.positionDisplayOrder))
      .limit(10),

    db
      .select({
        positionNumber: seasonConstructorStandings.positionNumber,
        positionText: seasonConstructorStandings.positionText,
        points: seasonConstructorStandings.points,
        championshipWon: seasonConstructorStandings.championshipWon,
        constructorId: constructors.id,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
      })
      .from(seasonConstructorStandings)
      .innerJoin(
        constructors,
        eq(seasonConstructorStandings.constructorId, constructors.id),
      )
      .where(eq(seasonConstructorStandings.year, latestYear))
      .orderBy(asc(seasonConstructorStandings.positionDisplayOrder))
      .limit(10),

    db
      .select({
        raceId: races.id,
        year: races.year,
        round: races.round,
        date: races.date,
        officialName: races.officialName,
        gpName: grandPrix.name,
        circuitSlug: circuits.slug,
        circuitName: circuits.name,
        winnerSlug: drivers.slug,
        winnerName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
      })
      .from(races)
      .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
      .innerJoin(circuits, eq(races.circuitId, circuits.id))
      .innerJoin(
        raceResults,
        and(eq(raceResults.raceId, races.id), eq(raceResults.positionNumber, 1)),
      )
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
      .orderBy(desc(races.date), desc(races.round))
      .limit(8),

    db
      .select({
        slug: drivers.slug,
        name: drivers.name,
        value: driverCareerStats.wins,
      })
      .from(driverCareerStats)
      .innerJoin(drivers, eq(driverCareerStats.driverId, drivers.id))
      .orderBy(desc(driverCareerStats.wins), asc(drivers.name))
      .limit(8),

    db
      .select({
        slug: drivers.slug,
        name: drivers.name,
        value: driverCareerStats.poles,
      })
      .from(driverCareerStats)
      .innerJoin(drivers, eq(driverCareerStats.driverId, drivers.id))
      .orderBy(desc(driverCareerStats.poles), asc(drivers.name))
      .limit(8),

    db
      .select({
        slug: drivers.slug,
        name: drivers.name,
        value: driverCareerStats.championships,
      })
      .from(driverCareerStats)
      .innerJoin(drivers, eq(driverCareerStats.driverId, drivers.id))
      .where(gte(driverCareerStats.championships, 1))
      .orderBy(desc(driverCareerStats.championships), desc(driverCareerStats.wins))
      .limit(8),

    db
      .select({
        slug: drivers.slug,
        name: drivers.name,
        value: driverCareerStats.raceStarts,
      })
      .from(driverCareerStats)
      .innerJoin(drivers, eq(driverCareerStats.driverId, drivers.id))
      .orderBy(desc(driverCareerStats.raceStarts), asc(drivers.name))
      .limit(8),
  ]);

  return {
    latestYear,
    driverStandings,
    constructorStandings,
    recentRaces,
    leaders: {
      wins: topWins,
      poles: topPoles,
      championships: topChampionships,
      starts: topStarts,
    },
  };
}

export async function getAllDriversWithCareerStats() {
  const rows = await db
    .select({
      id: drivers.id,
      slug: drivers.slug,
      name: drivers.name,
      abbreviation: drivers.abbreviation,
      nationality: countries.name,
      nationalityCode: countries.alpha3Code,
      firstYear: driverCareerStats.firstYear,
      lastYear: driverCareerStats.lastYear,
      seasonsCount: driverCareerStats.seasonsCount,
      championships: driverCareerStats.championships,
      raceStarts: driverCareerStats.raceStarts,
      wins: driverCareerStats.wins,
      podiums: driverCareerStats.podiums,
      poles: driverCareerStats.poles,
      fastestLaps: driverCareerStats.fastestLaps,
      points: driverCareerStats.points,
      winPct: driverCareerStats.winPct,
    })
    .from(drivers)
    .innerJoin(driverCareerStats, eq(drivers.id, driverCareerStats.driverId))
    .leftJoin(countries, eq(drivers.nationalityCountryId, countries.id))
    .orderBy(
      desc(driverCareerStats.championships),
      desc(driverCareerStats.wins),
      desc(driverCareerStats.raceStarts),
      asc(drivers.name),
    );

  return rows.map((r) => ({
    ...r,
    pointsNum: toNum(r.points) ?? 0,
    winPctNum: toNum(r.winPct),
  }));
}

export async function getDriverProfile(slug: string) {
  const driverRows = await db
    .select({
      id: drivers.id,
      slug: drivers.slug,
      name: drivers.name,
      firstName: drivers.firstName,
      lastName: drivers.lastName,
      fullName: drivers.fullName,
      abbreviation: drivers.abbreviation,
      permanentNumber: drivers.permanentNumber,
      gender: drivers.gender,
      dateOfBirth: drivers.dateOfBirth,
      dateOfDeath: drivers.dateOfDeath,
      placeOfBirth: drivers.placeOfBirth,
      nationality: countries.name,
      nationalityCode: countries.alpha3Code,
    })
    .from(drivers)
    .leftJoin(countries, eq(drivers.nationalityCountryId, countries.id))
    .where(eq(drivers.slug, slug))
    .limit(1);

  const driver = driverRows[0];
  if (!driver) return null;

  const [careerRows, seasonRows, rawH2hRows, recentRaces, allConstructors] =
    await Promise.all([
      db
        .select()
        .from(driverCareerStats)
        .where(eq(driverCareerStats.driverId, driver.id))
        .limit(1),

      db
        .select()
        .from(driverSeasonStats)
        .where(eq(driverSeasonStats.driverId, driver.id))
        .orderBy(desc(driverSeasonStats.year)),

      db
        .select()
        .from(teammateH2h)
        .where(
          or(
            eq(teammateH2h.driverAId, driver.id),
            eq(teammateH2h.driverBId, driver.id),
          ),
        )
        .orderBy(desc(teammateH2h.year), asc(teammateH2h.constructorId)),

      db
        .select({
          raceId: races.id,
          year: races.year,
          round: races.round,
          date: races.date,
          gpName: grandPrix.name,
          circuitSlug: circuits.slug,
          circuitName: circuits.name,
          constructorSlug: constructors.slug,
          constructorName: constructors.name,
          gridPositionNumber: raceResults.gridPositionNumber,
          positionNumber: raceResults.positionNumber,
          positionText: raceResults.positionText,
          points: raceResults.points,
          reasonRetired: raceResults.reasonRetired,
          fastestLap: raceResults.fastestLap,
          polePosition: raceResults.polePosition,
        })
        .from(raceResults)
        .innerJoin(races, eq(raceResults.raceId, races.id))
        .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
        .innerJoin(circuits, eq(races.circuitId, circuits.id))
        .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
        .where(eq(raceResults.driverId, driver.id))
        .orderBy(desc(races.date), desc(races.round))
        .limit(25),

      db
        .select({
          id: constructors.id,
          slug: constructors.slug,
          name: constructors.name,
        })
        .from(constructors),
    ]);

  const constructorMap = new Map(allConstructors.map((c) => [c.id, c]));

  const orientedH2h = rawH2hRows.map((r) => orientTeammateH2H(r, driver.id));
  const teammateIds = Array.from(
    new Set(orientedH2h.map((h) => h.teammateId)),
  );
  const teammateRows =
    teammateIds.length > 0
      ? await db
          .select({ id: drivers.id, slug: drivers.slug, name: drivers.name })
          .from(drivers)
          .where(inArray(drivers.id, teammateIds))
      : [];
  const teammateMap = new Map(teammateRows.map((d) => [d.id, d]));

  const seasonsEnriched = seasonRows.map((s) => ({
    ...s,
    pointsNum: toNum(s.points) ?? 0,
    avgFinishNum: toNum(s.avgFinish),
    avgGridNum: toNum(s.avgGrid),
    constructors: (s.constructorIds ?? []).map((cid) => ({
      id: cid,
      slug: constructorMap.get(cid)?.slug ?? cid,
      name: constructorMap.get(cid)?.name ?? cid,
    })),
  }));

  const h2hEnriched: Array<
    OrientedTeammateH2H & {
      teammateName: string;
      teammateSlug: string;
      constructorName: string;
      constructorSlug: string;
    }
  > = orientedH2h.map((h) => ({
    ...h,
    teammateName: teammateMap.get(h.teammateId)?.name ?? h.teammateId,
    teammateSlug: teammateMap.get(h.teammateId)?.slug ?? h.teammateId,
    constructorName:
      constructorMap.get(h.constructorId)?.name ?? h.constructorId,
    constructorSlug:
      constructorMap.get(h.constructorId)?.slug ?? h.constructorId,
  }));

  return {
    driver,
    career: careerRows[0] ?? null,
    seasons: seasonsEnriched,
    teammateH2h: h2hEnriched,
    recentRaces,
  };
}

export async function getAllConstructorsWithCareerStats() {
  const rows = await db
    .select({
      id: constructors.id,
      slug: constructors.slug,
      name: constructors.name,
      fullName: constructors.fullName,
      country: countries.name,
      lineageId: constructorLineages.id,
      lineageName: constructorLineages.displayName,
      firstYear: constructorCareerStats.firstYear,
      lastYear: constructorCareerStats.lastYear,
      seasonsCount: constructorCareerStats.seasonsCount,
      constructorsChampionships:
        constructorCareerStats.constructorsChampionships,
      driversChampionships: constructorCareerStats.driversChampionships,
      raceStarts: constructorCareerStats.raceStarts,
      wins: constructorCareerStats.wins,
      podiums: constructorCareerStats.podiums,
      poles: constructorCareerStats.poles,
      fastestLaps: constructorCareerStats.fastestLaps,
      oneTwoFinishes: constructorCareerStats.oneTwoFinishes,
      points: constructorCareerStats.points,
      winPct: constructorCareerStats.winPct,
    })
    .from(constructors)
    .innerJoin(
      constructorCareerStats,
      eq(constructors.id, constructorCareerStats.constructorId),
    )
    .leftJoin(countries, eq(constructors.countryId, countries.id))
    .leftJoin(
      constructorLineageMembers,
      eq(constructors.id, constructorLineageMembers.constructorId),
    )
    .leftJoin(
      constructorLineages,
      eq(constructorLineageMembers.lineageId, constructorLineages.id),
    )
    .orderBy(
      desc(constructorCareerStats.constructorsChampionships),
      desc(constructorCareerStats.wins),
      desc(constructorCareerStats.raceStarts),
      asc(constructors.name),
    );

  return rows.map((r) => ({
    ...r,
    pointsNum: toNum(r.points) ?? 0,
    winPctNum: toNum(r.winPct),
  }));
}

export async function getConstructorProfile(
  slug: string,
  includeLineage: boolean,
) {
  const baseRows = await db
    .select({
      id: constructors.id,
      slug: constructors.slug,
      name: constructors.name,
      fullName: constructors.fullName,
      country: countries.name,
    })
    .from(constructors)
    .leftJoin(countries, eq(constructors.countryId, countries.id))
    .where(eq(constructors.slug, slug))
    .limit(1);

  const constructor = baseRows[0];
  if (!constructor) return null;

  const lineageMembership = await db
    .select({
      lineageId: constructorLineageMembers.lineageId,
      displayName: constructorLineages.displayName,
      firstYear: constructorLineages.firstYear,
      lastYear: constructorLineages.lastYear,
    })
    .from(constructorLineageMembers)
    .innerJoin(
      constructorLineages,
      eq(constructorLineageMembers.lineageId, constructorLineages.id),
    )
    .where(eq(constructorLineageMembers.constructorId, constructor.id))
    .limit(1);

  const lineage = lineageMembership[0] ?? null;

  const lineageMembers = lineage
    ? await db
        .select({
          constructorId: constructors.id,
          slug: constructors.slug,
          name: constructors.name,
          yearFrom: constructorLineageMembers.yearFrom,
          yearTo: constructorLineageMembers.yearTo,
        })
        .from(constructorLineageMembers)
        .innerJoin(
          constructors,
          eq(constructorLineageMembers.constructorId, constructors.id),
        )
        .where(eq(constructorLineageMembers.lineageId, lineage.lineageId))
        .orderBy(asc(constructorLineageMembers.yearFrom), asc(constructors.name))
    : [];

  const targetIds =
    includeLineage && lineageMembers.length > 0
      ? lineageMembers.map((m) => m.constructorId)
      : [constructor.id];

  const [careerRows, seasonHistory, topDrivers] = await Promise.all([
    db
      .select()
      .from(constructorCareerStats)
      .where(inArray(constructorCareerStats.constructorId, targetIds)),

    db
      .select({
        year: races.year,
        constructorId: constructors.id,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        starts: sql<number>`COUNT(DISTINCT ${raceResults.raceId}) FILTER (WHERE ${raceResults.positionText} NOT IN ('DNS','DNQ','DNPQ','EX','WD'))`,
        wins: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} = 1)`,
        podiums: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} IN (1,2,3))`,
        poles: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.polePosition} IS TRUE)`,
        fastestLaps: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.fastestLap} IS TRUE)`,
        points: sql<string>`COALESCE(SUM(${raceResults.points}), 0)`,
        wccPosition: seasonConstructorStandings.positionNumber,
        wccWon: seasonConstructorStandings.championshipWon,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
      .leftJoin(
        seasonConstructorStandings,
        and(
          eq(seasonConstructorStandings.year, races.year),
          eq(seasonConstructorStandings.constructorId, constructors.id),
        ),
      )
      .where(inArray(raceResults.constructorId, targetIds))
      .groupBy(
        races.year,
        constructors.id,
        constructors.slug,
        constructors.name,
        seasonConstructorStandings.positionNumber,
        seasonConstructorStandings.championshipWon,
      )
      .orderBy(desc(races.year), asc(constructors.name)),

    db
      .select({
        driverId: drivers.id,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        firstYear: sql<number>`MIN(${races.year})`,
        lastYear: sql<number>`MAX(${races.year})`,
        starts: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionText} NOT IN ('DNS','DNQ','DNPQ','EX','WD'))`,
        wins: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} = 1)`,
        podiums: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} IN (1,2,3))`,
        poles: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.polePosition} IS TRUE)`,
        points: sql<string>`COALESCE(SUM(${raceResults.points}), 0)`,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .where(inArray(raceResults.constructorId, targetIds))
      .groupBy(drivers.id, drivers.slug, drivers.name)
      .orderBy(
        desc(sql`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} = 1)`),
        desc(sql`COUNT(*) FILTER (WHERE ${raceResults.positionText} NOT IN ('DNS','DNQ','DNPQ','EX','WD'))`),
      )
      .limit(25),
  ]);

  // Aggregate career stats across targetIds
  const distinctYears = new Set(seasonHistory.map((s) => s.year));
  const firstYears = careerRows
    .map((c) => c.firstYear)
    .filter((y): y is number => y !== null);
  const lastYears = careerRows
    .map((c) => c.lastYear)
    .filter((y): y is number => y !== null);

  const raceStarts = careerRows.reduce((sum, c) => sum + c.raceStarts, 0);
  const wins = careerRows.reduce((sum, c) => sum + c.wins, 0);
  const podiums = careerRows.reduce((sum, c) => sum + c.podiums, 0);
  const poles = careerRows.reduce((sum, c) => sum + c.poles, 0);
  const fastestLapsCount = careerRows.reduce((sum, c) => sum + c.fastestLaps, 0);
  const oneTwoFinishes = careerRows.reduce(
    (sum, c) => sum + c.oneTwoFinishes,
    0,
  );
  const constructorsChampionships = careerRows.reduce(
    (sum, c) => sum + c.constructorsChampionships,
    0,
  );
  const driversChampionships = careerRows.reduce(
    (sum, c) => sum + c.driversChampionships,
    0,
  );
  const totalPoints = careerRows.reduce(
    (sum, c) => sum + (toNum(c.points) ?? 0),
    0,
  );

  return {
    constructor,
    lineage,
    lineageMembers,
    includeLineage,
    summary: {
      firstYear: firstYears.length ? Math.min(...firstYears) : null,
      lastYear: lastYears.length ? Math.max(...lastYears) : null,
      seasonsCount: distinctYears.size,
      constructorsChampionships,
      driversChampionships,
      raceStarts,
      wins,
      podiums,
      poles,
      fastestLaps: fastestLapsCount,
      oneTwoFinishes,
      points: totalPoints,
      winPct: raceStarts > 0 ? (wins / raceStarts) * 100 : null,
    },
    seasons: seasonHistory.map((s) => ({
      ...s,
      starts: Number(s.starts),
      wins: Number(s.wins),
      podiums: Number(s.podiums),
      poles: Number(s.poles),
      fastestLaps: Number(s.fastestLaps),
      pointsNum: toNum(s.points) ?? 0,
    })),
    topDrivers: topDrivers.map((d) => ({
      ...d,
      starts: Number(d.starts),
      wins: Number(d.wins),
      podiums: Number(d.podiums),
      poles: Number(d.poles),
      pointsNum: toNum(d.points) ?? 0,
    })),
  };
}

export async function getAllSeasonsSummary() {
  const [seasonRows, raceCounts, driverChamps, constructorChamps] =
    await Promise.all([
      db.select({ year: seasons.year }).from(seasons).orderBy(desc(seasons.year)),
      db
        .select({
          year: races.year,
          racesCount: sql<number>`COUNT(*)`,
        })
        .from(races)
        .groupBy(races.year),
      db
        .select({
          year: seasonDriverStandings.year,
          driverSlug: drivers.slug,
          driverName: drivers.name,
          points: seasonDriverStandings.points,
        })
        .from(seasonDriverStandings)
        .innerJoin(drivers, eq(seasonDriverStandings.driverId, drivers.id))
        .where(eq(seasonDriverStandings.championshipWon, true)),
      db
        .select({
          year: seasonConstructorStandings.year,
          constructorSlug: constructors.slug,
          constructorName: constructors.name,
          points: seasonConstructorStandings.points,
        })
        .from(seasonConstructorStandings)
        .innerJoin(
          constructors,
          eq(seasonConstructorStandings.constructorId, constructors.id),
        )
        .where(eq(seasonConstructorStandings.championshipWon, true)),
    ]);

  const countMap = new Map(raceCounts.map((r) => [r.year, Number(r.racesCount)]));
  const wdcMap = new Map(driverChamps.map((d) => [d.year, d]));
  const wccMap = new Map(constructorChamps.map((c) => [c.year, c]));

  return seasonRows.map((s) => ({
    year: s.year,
    racesCount: countMap.get(s.year) ?? 0,
    driverChampion: wdcMap.get(s.year) ?? null,
    constructorChampion: wccMap.get(s.year) ?? null,
  }));
}

export async function getSeasonDetail(year: number) {
  const seasonExists = await db
    .select({ year: seasons.year })
    .from(seasons)
    .where(eq(seasons.year, year))
    .limit(1);

  if (seasonExists.length === 0) return null;

  const [
    allYears,
    driverStandings,
    constructorStandings,
    raceCalendar,
    seasonWinners,
    seasonPoles,
    seasonConstructorAgg,
  ] = await Promise.all([
    db.select({ year: seasons.year }).from(seasons).orderBy(asc(seasons.year)),

    db
      .select({
        positionDisplayOrder: seasonDriverStandings.positionDisplayOrder,
        positionNumber: seasonDriverStandings.positionNumber,
        positionText: seasonDriverStandings.positionText,
        points: seasonDriverStandings.points,
        championshipWon: seasonDriverStandings.championshipWon,
        driverId: drivers.id,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        nationalityCode: countries.alpha3Code,
        starts: driverSeasonStats.raceStarts,
        wins: driverSeasonStats.wins,
        podiums: driverSeasonStats.podiums,
        poles: driverSeasonStats.poles,
        fastestLaps: driverSeasonStats.fastestLaps,
      })
      .from(seasonDriverStandings)
      .innerJoin(drivers, eq(seasonDriverStandings.driverId, drivers.id))
      .leftJoin(countries, eq(drivers.nationalityCountryId, countries.id))
      .leftJoin(
        driverSeasonStats,
        and(
          eq(driverSeasonStats.year, seasonDriverStandings.year),
          eq(driverSeasonStats.driverId, seasonDriverStandings.driverId),
        ),
      )
      .where(eq(seasonDriverStandings.year, year))
      .orderBy(asc(seasonDriverStandings.positionDisplayOrder)),

    db
      .select({
        positionDisplayOrder: seasonConstructorStandings.positionDisplayOrder,
        positionNumber: seasonConstructorStandings.positionNumber,
        positionText: seasonConstructorStandings.positionText,
        points: seasonConstructorStandings.points,
        championshipWon: seasonConstructorStandings.championshipWon,
        constructorId: constructors.id,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
      })
      .from(seasonConstructorStandings)
      .innerJoin(
        constructors,
        eq(seasonConstructorStandings.constructorId, constructors.id),
      )
      .where(eq(seasonConstructorStandings.year, year))
      .orderBy(asc(seasonConstructorStandings.positionDisplayOrder)),

    db
      .select({
        id: races.id,
        round: races.round,
        date: races.date,
        officialName: races.officialName,
        gpName: grandPrix.name,
        circuitSlug: circuits.slug,
        circuitName: circuits.name,
        laps: races.laps,
      })
      .from(races)
      .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
      .innerJoin(circuits, eq(races.circuitId, circuits.id))
      .where(eq(races.year, year))
      .orderBy(asc(races.round)),

    db
      .select({
        raceId: raceResults.raceId,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
      .where(and(eq(races.year, year), eq(raceResults.positionNumber, 1))),

    db
      .select({
        raceId: raceResults.raceId,
        driverSlug: drivers.slug,
        driverName: drivers.name,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .where(and(eq(races.year, year), eq(raceResults.polePosition, true))),

    db
      .select({
        constructorId: raceResults.constructorId,
        wins: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} = 1)`,
        podiums: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.positionNumber} IN (1,2,3))`,
        poles: sql<number>`COUNT(*) FILTER (WHERE ${raceResults.polePosition} IS TRUE)`,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .where(eq(races.year, year))
      .groupBy(raceResults.constructorId),
  ]);

  const yearsList = allYears.map((y) => y.year);
  const idx = yearsList.indexOf(year);
  const prevYear = idx > 0 ? yearsList[idx - 1] : null;
  const nextYear = idx >= 0 && idx < yearsList.length - 1 ? yearsList[idx + 1] : null;

  const winnerMap = new Map(seasonWinners.map((w) => [w.raceId, w]));
  const poleMap = new Map(seasonPoles.map((p) => [p.raceId, p]));
  const constAggMap = new Map(
    seasonConstructorAgg.map((c) => [
      c.constructorId,
      { wins: Number(c.wins), podiums: Number(c.podiums), poles: Number(c.poles) },
    ]),
  );

  return {
    year,
    prevYear,
    nextYear,
    driverStandings: driverStandings.map((d) => ({
      ...d,
      pointsNum: toNum(d.points) ?? 0,
    })),
    constructorStandings: constructorStandings.map((c) => ({
      ...c,
      pointsNum: toNum(c.points) ?? 0,
      wins: constAggMap.get(c.constructorId)?.wins ?? 0,
      podiums: constAggMap.get(c.constructorId)?.podiums ?? 0,
      poles: constAggMap.get(c.constructorId)?.poles ?? 0,
    })),
    races: raceCalendar.map((r) => ({
      ...r,
      winner: winnerMap.get(r.id) ?? null,
      pole: poleMap.get(r.id) ?? null,
    })),
  };
}

export async function getRaceBoxScore(year: number, round: number) {
  const raceRows = await db
    .select({
      id: races.id,
      year: races.year,
      round: races.round,
      date: races.date,
      time: races.time,
      officialName: races.officialName,
      qualifyingFormat: races.qualifyingFormat,
      sprintQualifyingFormat: races.sprintQualifyingFormat,
      laps: races.laps,
      distanceKm: races.distanceKm,
      courseLengthKm: races.courseLengthKm,
      turns: races.turns,
      gpName: grandPrix.name,
      circuitId: circuits.id,
      circuitSlug: circuits.slug,
      circuitName: circuits.name,
      circuitPlace: circuits.placeName,
      circuitCountry: countries.name,
    })
    .from(races)
    .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
    .innerJoin(circuits, eq(races.circuitId, circuits.id))
    .leftJoin(countries, eq(circuits.countryId, countries.id))
    .where(and(eq(races.year, year), eq(races.round, round)))
    .limit(1);

  const race = raceRows[0];
  if (!race) return null;

  const [
    seasonRounds,
    raceClassification,
    qualifyingRows,
    sprintRows,
    pitStopRows,
    fastestLapRows,
  ] = await Promise.all([
    db
      .select({ round: races.round })
      .from(races)
      .where(eq(races.year, year))
      .orderBy(asc(races.round)),

    db
      .select({
        positionDisplayOrder: raceResults.positionDisplayOrder,
        positionNumber: raceResults.positionNumber,
        positionText: raceResults.positionText,
        driverNumber: raceResults.driverNumber,
        driverId: raceResults.driverId,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        laps: raceResults.laps,
        timeText: raceResults.timeText,
        gapText: raceResults.gapText,
        reasonRetired: raceResults.reasonRetired,
        points: raceResults.points,
        gridPositionNumber: raceResults.gridPositionNumber,
        positionsGained: raceResults.positionsGained,
        pitStops: raceResults.pitStops,
        fastestLap: raceResults.fastestLap,
        polePosition: raceResults.polePosition,
        sharedCar: raceResults.sharedCar,
      })
      .from(raceResults)
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
      .where(eq(raceResults.raceId, race.id))
      .orderBy(asc(raceResults.positionDisplayOrder)),

    db
      .select({
        sessionType: qualifyingResults.sessionType,
        positionDisplayOrder: qualifyingResults.positionDisplayOrder,
        positionNumber: qualifyingResults.positionNumber,
        positionText: qualifyingResults.positionText,
        driverNumber: qualifyingResults.driverNumber,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        timeText: qualifyingResults.timeText,
        q1Text: qualifyingResults.q1Text,
        q2Text: qualifyingResults.q2Text,
        q3Text: qualifyingResults.q3Text,
        gapMillis: qualifyingResults.gapMillis,
        laps: qualifyingResults.laps,
      })
      .from(qualifyingResults)
      .innerJoin(drivers, eq(qualifyingResults.driverId, drivers.id))
      .innerJoin(constructors, eq(qualifyingResults.constructorId, constructors.id))
      .where(eq(qualifyingResults.raceId, race.id))
      .orderBy(asc(qualifyingResults.positionDisplayOrder)),

    db
      .select({
        positionDisplayOrder: sprintResults.positionDisplayOrder,
        positionNumber: sprintResults.positionNumber,
        positionText: sprintResults.positionText,
        driverNumber: sprintResults.driverNumber,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        laps: sprintResults.laps,
        timeText: sprintResults.timeText,
        reasonRetired: sprintResults.reasonRetired,
        points: sprintResults.points,
        gridPositionNumber: sprintResults.gridPositionNumber,
        positionsGained: sprintResults.positionsGained,
      })
      .from(sprintResults)
      .innerJoin(drivers, eq(sprintResults.driverId, drivers.id))
      .innerJoin(constructors, eq(sprintResults.constructorId, constructors.id))
      .where(eq(sprintResults.raceId, race.id))
      .orderBy(asc(sprintResults.positionDisplayOrder)),

    db
      .select({
        positionDisplayOrder: pitStops.positionDisplayOrder,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        stop: pitStops.stop,
        lap: pitStops.lap,
        timeText: pitStops.timeText,
        timeMillis: pitStops.timeMillis,
      })
      .from(pitStops)
      .innerJoin(drivers, eq(pitStops.driverId, drivers.id))
      .innerJoin(constructors, eq(pitStops.constructorId, constructors.id))
      .where(eq(pitStops.raceId, race.id))
      .orderBy(asc(pitStops.positionDisplayOrder)),

    db
      .select({
        positionDisplayOrder: fastestLaps.positionDisplayOrder,
        positionNumber: fastestLaps.positionNumber,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
        lap: fastestLaps.lap,
        timeText: fastestLaps.timeText,
        timeMillis: fastestLaps.timeMillis,
        gapMillis: fastestLaps.gapMillis,
      })
      .from(fastestLaps)
      .innerJoin(drivers, eq(fastestLaps.driverId, drivers.id))
      .innerJoin(constructors, eq(fastestLaps.constructorId, constructors.id))
      .where(eq(fastestLaps.raceId, race.id))
      .orderBy(asc(fastestLaps.positionDisplayOrder)),
  ]);

  const roundList = seasonRounds.map((r) => r.round);
  const rIdx = roundList.indexOf(round);
  const prevRound = rIdx > 0 ? roundList[rIdx - 1] : null;
  const nextRound =
    rIdx >= 0 && rIdx < roundList.length - 1 ? roundList[rIdx + 1] : null;

  return {
    race,
    prevRound,
    nextRound,
    raceClassification,
    qualifying: qualifyingRows.filter((q) => q.sessionType === "qualifying"),
    sprintQualifying: qualifyingRows.filter(
      (q) => q.sessionType === "sprint_qualifying",
    ),
    sprint: sprintRows,
    pitStops: pitStopRows,
    fastestLaps: fastestLapRows,
  };
}

export async function getAllCircuitsWithRecords() {
  return db
    .select({
      id: circuits.id,
      slug: circuits.slug,
      name: circuits.name,
      placeName: circuits.placeName,
      country: countries.name,
      type: circuits.type,
      direction: circuits.direction,
      lengthKm: circuits.lengthKm,
      turns: circuits.turns,
      racesHeld: circuitRecords.racesHeld,
      firstYear: circuitRecords.firstYear,
      lastYear: circuitRecords.lastYear,
      lapRecordText: circuitRecords.lapRecordText,
      lapRecordYear: circuitRecords.lapRecordYear,
    })
    .from(circuits)
    .innerJoin(circuitRecords, eq(circuits.id, circuitRecords.circuitId))
    .leftJoin(countries, eq(circuits.countryId, countries.id))
    .orderBy(desc(circuitRecords.racesHeld), asc(circuits.name));
}

export async function getCircuitDetail(slug: string) {
  const circuitRows = await db
    .select({
      id: circuits.id,
      slug: circuits.slug,
      name: circuits.name,
      fullName: circuits.fullName,
      previousNames: circuits.previousNames,
      type: circuits.type,
      direction: circuits.direction,
      placeName: circuits.placeName,
      country: countries.name,
      latitude: circuits.latitude,
      longitude: circuits.longitude,
      lengthKm: circuits.lengthKm,
      turns: circuits.turns,
    })
    .from(circuits)
    .leftJoin(countries, eq(circuits.countryId, countries.id))
    .where(eq(circuits.slug, slug))
    .limit(1);

  const circuit = circuitRows[0];
  if (!circuit) return null;

  const [recordRows, raceRows, winners, poles] = await Promise.all([
    db
      .select()
      .from(circuitRecords)
      .where(eq(circuitRecords.circuitId, circuit.id))
      .limit(1),

    db
      .select({
        id: races.id,
        year: races.year,
        round: races.round,
        date: races.date,
        officialName: races.officialName,
        gpName: grandPrix.name,
        laps: races.laps,
      })
      .from(races)
      .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
      .where(eq(races.circuitId, circuit.id))
      .orderBy(desc(races.year), desc(races.round)),

    db
      .select({
        raceId: raceResults.raceId,
        driverSlug: drivers.slug,
        driverName: drivers.name,
        constructorSlug: constructors.slug,
        constructorName: constructors.name,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .innerJoin(constructors, eq(raceResults.constructorId, constructors.id))
      .where(
        and(eq(races.circuitId, circuit.id), eq(raceResults.positionNumber, 1)),
      ),

    db
      .select({
        raceId: raceResults.raceId,
        driverSlug: drivers.slug,
        driverName: drivers.name,
      })
      .from(raceResults)
      .innerJoin(races, eq(raceResults.raceId, races.id))
      .innerJoin(drivers, eq(raceResults.driverId, drivers.id))
      .where(
        and(eq(races.circuitId, circuit.id), eq(raceResults.polePosition, true)),
      ),
  ]);

  const record = recordRows[0] ?? null;
  const driverIdsToResolve = [
    record?.mostWinsDriverId,
    record?.mostPolesDriverId,
    record?.lapRecordDriverId,
  ].filter((id): id is string => Boolean(id));

  const [resolvedDrivers, resolvedConstructor] = await Promise.all([
    driverIdsToResolve.length > 0
      ? db
          .select({ id: drivers.id, slug: drivers.slug, name: drivers.name })
          .from(drivers)
          .where(inArray(drivers.id, driverIdsToResolve))
      : Promise.resolve([]),
    record?.mostWinsConstructorId
      ? db
          .select({
            id: constructors.id,
            slug: constructors.slug,
            name: constructors.name,
          })
          .from(constructors)
          .where(eq(constructors.id, record.mostWinsConstructorId))
      : Promise.resolve([]),
  ]);

  const dMap = new Map(resolvedDrivers.map((d) => [d.id, d]));
  const cRow = resolvedConstructor[0] ?? null;

  const winnerMap = new Map(winners.map((w) => [w.raceId, w]));
  const poleMap = new Map(poles.map((p) => [p.raceId, p]));

  return {
    circuit,
    records: record
      ? {
          ...record,
          mostWinsDriver: record.mostWinsDriverId
            ? (dMap.get(record.mostWinsDriverId) ?? null)
            : null,
          mostPolesDriver: record.mostPolesDriverId
            ? (dMap.get(record.mostPolesDriverId) ?? null)
            : null,
          lapRecordDriver: record.lapRecordDriverId
            ? (dMap.get(record.lapRecordDriverId) ?? null)
            : null,
          mostWinsConstructor: cRow,
        }
      : null,
    races: raceRows.map((r) => ({
      ...r,
      winner: winnerMap.get(r.id) ?? null,
      pole: poleMap.get(r.id) ?? null,
    })),
  };
}


export async function getRaceAnalytics(raceId: number) {
  const [stintRows, lapRows, weatherRows, assetRows] = await Promise.all([
    db
      .select({
        sessionType: stints.sessionType,
        driverId: stints.driverId,
        driverName: drivers.name,
        driverSlug: drivers.slug,
        abbreviation: drivers.abbreviation,
        stintNumber: stints.stintNumber,
        compound: stints.compound,
        startLap: stints.startLap,
        endLap: stints.endLap,
        lapsCount: stints.lapsCount,
        tyreAgeAtStart: stints.tyreAgeAtStart,
        cleanAirAvgMillis: stints.cleanAirAvgMillis,
        degSlopeMillisPerLap: stints.degSlopeMillisPerLap,
      })
      .from(stints)
      .innerJoin(drivers, eq(stints.driverId, drivers.id))
      .where(and(eq(stints.raceId, raceId), eq(stints.sessionType, "R")))
      .orderBy(asc(stints.driverId), asc(stints.stintNumber)),

    db
      .select({
        driverId: laps.driverId,
        driverName: drivers.name,
        abbreviation: drivers.abbreviation,
        lapNumber: laps.lapNumber,
        lapTimeMillis: laps.lapTimeMillis,
        compound: laps.compound,
        stintNumber: laps.stintNumber,
        isQuickLap: laps.isQuickLap,
        isPitInLap: laps.isPitInLap,
        isPitOutLap: laps.isPitOutLap,
        positionAtLap: laps.positionAtLap,
      })
      .from(laps)
      .innerJoin(drivers, eq(laps.driverId, drivers.id))
      .where(and(eq(laps.raceId, raceId), eq(laps.sessionType, "R")))
      .orderBy(asc(laps.driverId), asc(laps.lapNumber)),

    db
      .select()
      .from(sessionWeather)
      .where(eq(sessionWeather.raceId, raceId)),

    db
      .select({
        id: telemetryAssets.id,
        sessionType: telemetryAssets.sessionType,
        driverId: telemetryAssets.driverId,
        driverName: drivers.name,
        abbreviation: drivers.abbreviation,
        lapNumber: telemetryAssets.lapNumber,
        assetType: telemetryAssets.assetType,
        storageKey: telemetryAssets.storageKey,
        byteSize: telemetryAssets.byteSize,
      })
      .from(telemetryAssets)
      .leftJoin(drivers, eq(telemetryAssets.driverId, drivers.id))
      .where(eq(telemetryAssets.raceId, raceId))
      .orderBy(asc(telemetryAssets.sessionType), asc(drivers.name)),
  ]);

  const trackMapAsset =
    assetRows.find((a) => a.assetType === "track_map")?.storageKey ?? null;
  const lapTraces = assetRows.filter((a) => a.assetType === "lap_trace");

  return {
    hasAnalytics:
      stintRows.length > 0 || lapRows.length > 0 || lapTraces.length > 0,
    stints: stintRows,
    laps: lapRows,
    weather: weatherRows,
    trackMapKey: trackMapAsset,
    telemetryTraces: lapTraces,
  };
}

export async function getSyncedTelemetryRaces() {
  const rows = await db
    .select({
      raceId: races.id,
      year: races.year,
      round: races.round,
      gpName: grandPrix.name,
      sessionType: telemetryAssets.sessionType,
      assetType: telemetryAssets.assetType,
      driverId: telemetryAssets.driverId,
      driverName: drivers.name,
      abbreviation: drivers.abbreviation,
      lapNumber: telemetryAssets.lapNumber,
      storageKey: telemetryAssets.storageKey,
    })
    .from(telemetryAssets)
    .innerJoin(races, eq(telemetryAssets.raceId, races.id))
    .innerJoin(grandPrix, eq(races.grandPrixId, grandPrix.id))
    .leftJoin(drivers, eq(telemetryAssets.driverId, drivers.id))
    .orderBy(desc(races.year), desc(races.round), asc(drivers.name));

  const byRace = new Map<
    number,
    {
      raceId: number;
      year: number;
      round: number;
      gpName: string;
      trackMapKey: string | null;
      traces: Array<{
        sessionType: string;
        driverId: string;
        driverName: string;
        abbreviation: string;
        lapNumber: number | null;
        storageKey: string;
      }>;
    }
  >();

  for (const r of rows) {
    let entry = byRace.get(r.raceId);
    if (!entry) {
      entry = {
        raceId: r.raceId,
        year: r.year,
        round: r.round,
        gpName: r.gpName,
        trackMapKey: null,
        traces: [],
      };
      byRace.set(r.raceId, entry);
    }
    if (r.assetType === "track_map") {
      entry.trackMapKey = r.storageKey;
    } else if (r.assetType === "lap_trace" && r.driverId) {
      entry.traces.push({
        sessionType: r.sessionType,
        driverId: r.driverId,
        driverName: r.driverName ?? r.driverId,
        abbreviation: r.abbreviation ?? r.driverId.slice(0, 3).toUpperCase(),
        lapNumber: r.lapNumber,
        storageKey: r.storageKey,
      });
    }
  }

  return Array.from(byRace.values()).filter((r) => r.traces.length >= 2);
}

export async function getAllDriversShortList() {
  return db
    .select({
      id: drivers.id,
      slug: drivers.slug,
      name: drivers.name,
      wins: driverCareerStats.wins,
      raceStarts: driverCareerStats.raceStarts,
    })
    .from(drivers)
    .innerJoin(driverCareerStats, eq(drivers.id, driverCareerStats.driverId))
    .orderBy(desc(driverCareerStats.wins), desc(driverCareerStats.raceStarts), asc(drivers.name));
}

export async function getDriverComparison(slugA: string, slugB: string) {
  const [profA, profB] = await Promise.all([
    getDriverProfile(slugA),
    getDriverProfile(slugB),
  ]);
  if (!profA || !profB) return null;

  const sharedH2h = profA.teammateH2h.filter(
    (h) => h.teammateId === profB.driver.id,
  );

  return {
    driverA: profA,
    driverB: profB,
    sharedH2h,
  };
}
