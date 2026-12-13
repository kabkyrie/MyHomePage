(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;

    function createStats() {
        return {
            lastHits: 0,
            denies: 0,
            missedCreeps: 0,
            totalAttacks: 0,
            goldEarned: 0
        };
    }

    function addFloatingText(
        state,
        target,
        text,
        color,
        offsetX,
        offsetY
    ) {
        state.floatingTexts.push({
            x: target.x,
            y: target.y - 24,
            text: text,
            color: color,
            offsetX: offsetX || 0,
            offsetY: offsetY || 0,
            age: 0,
            duration: 1.2
        });
    }

    function addDeathEffect(state, target) {
        state.effects.push({
            type: "death",
            x: target.x,
            y: target.y,
            team: target.team,
            creepType: target.creepType,
            age: 0,
            duration: 0.7
        });
    }

    function recordHeroHit(state) {
        state.stats.totalAttacks += 1;
    }

    function recordDeath(state, target, source, hpBefore) {
        if (!target || target.deathRecorded) return;

        target.deathRecorded = true;

        const isPlayerKill = source && source.kind === "hero";
        const economy = Config.economy;

        if (isPlayerKill && target.team === Config.teams.enemy) {
            state.stats.lastHits += 1;
            state.stats.goldEarned += economy.lastHitGold;
            addDeathEffect(state, target);
            addFloatingText(
                state,
                target,
                "LAST HIT",
                Config.colors.gold,
                0,
                -16
            );
            addFloatingText(
                state,
                target,
                `+${economy.lastHitGold} GOLD`,
                Config.colors.gold,
                0,
                2
            );
            return;
        }

        if (
            isPlayerKill &&
            target.team === Config.teams.ally &&
            hpBefore / target.maxHp <= economy.denyThreshold
        ) {
            state.stats.denies += 1;
            state.stats.goldEarned += economy.denyGold;
            addDeathEffect(state, target);
            addFloatingText(
                state,
                target,
                "DENIED",
                Config.colors.blueLight,
                0,
                -16
            );
            addFloatingText(
                state,
                target,
                `+${economy.denyGold} GOLD`,
                Config.colors.gold,
                0,
                2
            );
            return;
        }

        if (!isPlayerKill && target.team === Config.teams.enemy) {
            state.stats.missedCreeps += 1;
            addDeathEffect(state, target);
        } else if (target.team === Config.teams.ally) {
            addDeathEffect(state, target);
        }
    }

    global.LHT.LastHit = {
        createStats: createStats,
        recordHeroHit: recordHeroHit,
        recordDeath: recordDeath
    };
})(window);
