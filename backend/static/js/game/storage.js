(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const STORAGE_KEY = "lht_results_v1";
    const VERSION = 1;
    const MAX_SESSIONS = 10;
    const HERO_IDS = ["anti_mage", "terrorblade"];

    function emptyBest() {
        return {
            anti_mage: {
                lastHitsPerMinute: 0,
                goldPerMinute: 0
            },
            terrorblade: {
                lastHitsPerMinute: 0,
                goldPerMinute: 0
            }
        };
    }

    function emptyData() {
        return {
            version: VERSION,
            sessions: [],
            best: emptyBest()
        };
    }

    function cleanNumber(value) {
        return (
            typeof value === "number" &&
            Number.isFinite(value) &&
            value >= 0
        ) ? value : 0;
    }

    function sanitizeSession(raw) {
        if (!raw || typeof raw !== "object") return null;
        if (HERO_IDS.indexOf(raw.heroId) === -1) return null;

        const date = new Date(raw.date);

        if (!Number.isFinite(date.getTime())) return null;

        return {
            id: typeof raw.id === "string" && raw.id
                ? raw.id
                : `${date.getTime()}-${raw.heroId}`,
            date: date.toISOString(),
            heroId: raw.heroId,
            heroName: typeof raw.heroName === "string"
                ? raw.heroName
                : raw.heroId,
            durationSeconds: cleanNumber(raw.durationSeconds),
            lastHits: Math.round(cleanNumber(raw.lastHits)),
            denies: Math.round(cleanNumber(raw.denies)),
            missedCreeps: Math.round(cleanNumber(raw.missedCreeps)),
            gold: Math.round(cleanNumber(raw.gold)),
            totalAttacks: Math.round(cleanNumber(raw.totalAttacks)),
            enemyKills: Math.round(cleanNumber(raw.enemyKills)),
            lastHitRate: cleanNumber(raw.lastHitRate),
            lastHitsPerMinute: cleanNumber(raw.lastHitsPerMinute),
            goldPerMinute: cleanNumber(raw.goldPerMinute)
        };
    }

    function normalizeBest(rawBest, sessions) {
        const best = emptyBest();

        for (const heroId of HERO_IDS) {
            const source = rawBest && rawBest[heroId];

            if (source) {
                best[heroId].lastHitsPerMinute =
                    cleanNumber(source.lastHitsPerMinute);
                best[heroId].goldPerMinute =
                    cleanNumber(source.goldPerMinute);
            }
        }

        for (const session of sessions) {
            const heroBest = best[session.heroId];

            if (!heroBest) continue;

            if (
                session.lastHitsPerMinute >
                heroBest.lastHitsPerMinute
            ) {
                heroBest.lastHitsPerMinute =
                    session.lastHitsPerMinute;
            }

            if (session.goldPerMinute > heroBest.goldPerMinute) {
                heroBest.goldPerMinute = session.goldPerMinute;
            }
        }

        return best;
    }

    function load() {
        let raw;

        try {
            raw = window.localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            return emptyData();
        }

        if (!raw) return emptyData();

        try {
            const parsed = JSON.parse(raw);

            if (
                !parsed ||
                parsed.version !== VERSION ||
                !Array.isArray(parsed.sessions)
            ) {
                return emptyData();
            }

            const sessions = parsed.sessions
                .map(sanitizeSession)
                .filter(Boolean)
                .slice(0, MAX_SESSIONS);

            return {
                version: VERSION,
                sessions: sessions,
                best: normalizeBest(parsed.best, sessions)
            };
        } catch (error) {
            return emptyData();
        }
    }

    function save(data) {
        try {
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(data)
            );
            return true;
        } catch (error) {
            return false;
        }
    }

    function addSession(record) {
        const data = load();
        const session = sanitizeSession(record);

        if (!session) {
            return { data: data, saved: false };
        }

        data.sessions.unshift(session);
        data.sessions = data.sessions.slice(0, MAX_SESSIONS);
        data.best = normalizeBest(data.best, data.sessions);
        const saved = save(data);

        return {
            data: data,
            saved: saved
        };
    }

    global.LHT.ResultsStore = {
        key: STORAGE_KEY,
        version: VERSION,
        maxSessions: MAX_SESSIONS,
        load: load,
        save: save,
        addSession: addSession
    };
})(window);
