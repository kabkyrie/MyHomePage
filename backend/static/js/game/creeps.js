(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;
    const Combat = global.LHT.Combat;

    function createCreep(team, type, x, y) {
        const stats = Config.creepTypes[type];

        return {
            kind: "creep",
            team: team,
            creepType: type,
            x: x,
            y: y,
            radius: stats.radius,
            hp: stats.hp,
            maxHp: stats.maxHp,
            speed: stats.speed,
            damage: stats.damage,
            attackRange: stats.attackRange,
            aggroRange: stats.aggroRange,
            attackCooldown: stats.attackCooldown,
            projectileSpeed: stats.projectileSpeed,
            attackPoint: type === "ranged" ? 0.24 : 0.18,
            attackTimer: 0,
            attackFlash: 0,
            attackAnimTime: 0,
            attackAnimActive: false,
            attackWindup: 0,
            pendingTarget: null,
            hitFlash: 0,
            target: null,
            facing: team === Config.teams.ally ? "right" : "left",
            moving: false,
            dead: false,
            deathRecorded: false
        };
    }

    function liveCount(state, team) {
        let count = 0;

        for (const creep of state.creeps) {
            if (!creep.dead && creep.hp > 0 && (!team || creep.team === team)) {
                count += 1;
            }
        }

        return count;
    }

    function spawnWave(state, team) {
        const composition = Config.waves.composition;

        if (
            liveCount(state, team) + composition.length >
            Config.waves.maxPerTeam
        ) {
            return false;
        }

        const spawn = team === Config.teams.ally
            ? Config.spawns.blue
            : Config.spawns.red;
        const offsets = Config.waves.laneOffsets;
        const middle = (composition.length - 1) / 2;

        for (let i = 0; i < composition.length; i++) {
            const type = composition[i];
            const y = Config.world.laneY + (
                offsets[i] !== undefined
                    ? offsets[i]
                    : (i - middle) * 36
            );
            const x = spawn.x +
                (i - middle) * Config.waves.spawnXStep;

            state.creeps.push(
                createCreep(team, type, x, y)
            );
        }

        return true;
    }

    function findNearestEnemyCreep(state, creep) {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const enemy of state.creeps) {
            if (
                enemy.dead ||
                enemy.hp <= 0 ||
                enemy.team === creep.team
            ) {
                continue;
            }

            const distance = Math.hypot(
                creep.x - enemy.x,
                creep.y - enemy.y
            );

            if (
                distance <= creep.aggroRange &&
                distance < nearestDistance
            ) {
                nearest = enemy;
                nearestDistance = distance;
            }
        }

        return nearest;
    }

    function moveToward(creep, x, y, maxStep) {
        const dx = x - creep.x;
        const dy = y - creep.y;
        const distance = Math.hypot(dx, dy);

        if (distance === 0 || maxStep <= 0) return;

        const step = Math.min(maxStep, distance);

        creep.x += dx / distance * step;
        creep.y += dy / distance * step;
    }

    function setCreepFacing(creep, dx) {
        if (dx < -0.5) {
            creep.facing = "left";
        } else if (dx > 0.5) {
            creep.facing = "right";
        }
    }

    function clampCreep(creep) {
        creep.x = Math.max(
            Config.creeps.clampMargin,
            Math.min(
                Config.world.width - Config.creeps.clampMargin,
                creep.x
            )
        );
        creep.y = Math.max(
            Config.creeps.clampMargin,
            Math.min(
                Config.world.height - Config.creeps.clampMargin,
                creep.y
            )
        );
    }

    function performCreepAttack(state, creep, target) {
        const source = {
            kind: "creep",
            team: creep.team
        };

        if (creep.creepType === "ranged") {
            Combat.createProjectile(state, {
                x: creep.x,
                y: creep.y,
                target: target,
                source: source,
                damage: creep.damage,
                speed: creep.projectileSpeed,
                radius: Config.creeps.projectileRadius
            });
        } else {
            Combat.applyDamage(
                state,
                target,
                creep.damage,
                source
            );
        }

        creep.attackFlash = 0.12;
    }

    function separateCreeps(state) {
        for (let i = 0; i < state.creeps.length; i++) {
            const first = state.creeps[i];

            if (first.dead || first.hp <= 0) continue;

            for (let j = i + 1; j < state.creeps.length; j++) {
                const second = state.creeps[j];

                if (second.dead || second.hp <= 0) continue;

                const dx = second.x - first.x;
                const dy = second.y - first.y;
                const distance = Math.hypot(dx, dy);
                const minimum = first.radius + second.radius +
                    Config.creeps.separation;

                if (distance >= minimum) continue;

                const nx = distance > 0
                    ? dx / distance
                    : Math.cos((i + j) * 1.7);
                const ny = distance > 0
                    ? dy / distance
                    : Math.sin((i + j) * 1.7);
                const push = (minimum - distance) / 2;

                first.x -= nx * push;
                first.y -= ny * push;
                second.x += nx * push;
                second.y += ny * push;

                first.x = Math.max(
                    Config.creeps.clampMargin,
                    Math.min(
                        Config.world.width - Config.creeps.clampMargin,
                        first.x
                    )
                );
                first.y = Math.max(
                    Config.creeps.clampMargin,
                    Math.min(
                        Config.world.height - Config.creeps.clampMargin,
                        first.y
                    )
                );
                second.x = Math.max(
                    Config.creeps.clampMargin,
                    Math.min(
                        Config.world.width - Config.creeps.clampMargin,
                        second.x
                    )
                );
                second.y = Math.max(
                    Config.creeps.clampMargin,
                    Math.min(
                        Config.world.height - Config.creeps.clampMargin,
                        second.y
                    )
                );
            }
        }
    }

    function updateCreeps(state, dt) {
        for (const creep of state.creeps) {
            if (creep.dead || creep.hp <= 0) continue;

            creep.attackTimer = Math.max(0, creep.attackTimer - dt);
            creep.attackFlash = Math.max(0, creep.attackFlash - dt);
            creep.hitFlash = Math.max(0, creep.hitFlash - dt);
            creep.moving = false;

            if (creep.attackAnimActive) {
                creep.attackAnimTime += dt;

                if (creep.attackAnimTime >= creep.attackPoint * 2.6) {
                    creep.attackAnimActive = false;
                }
            }

            if (creep.attackWindup > 0) {
                const pending = creep.pendingTarget;

                if (!Combat.isValidCreepTarget(state, pending)) {
                    creep.attackWindup = 0;
                    creep.pendingTarget = null;
                    creep.attackAnimActive = false;
                    creep.attackAnimTime = 0;
                    creep.attackTimer = 0;
                } else {
                    setCreepFacing(creep, pending.x - creep.x);
                    creep.attackWindup = Math.max(
                        0,
                        creep.attackWindup - dt
                    );

                    if (creep.attackWindup <= 0) {
                        creep.pendingTarget = null;
                        performCreepAttack(state, creep, pending);
                        creep.attackAnimTime = Math.max(
                            creep.attackAnimTime,
                            creep.attackPoint
                        );
                    }
                }

                clampCreep(creep);
                continue;
            }

            const target = findNearestEnemyCreep(state, creep);

            creep.target = target;

            if (target) {
                const distance = Math.hypot(
                    creep.x - target.x,
                    creep.y - target.y
                );
                const beforeX = creep.x;
                const beforeY = creep.y;

                setCreepFacing(creep, target.x - creep.x);

                if (distance > creep.attackRange) {
                    moveToward(
                        creep,
                        target.x,
                        target.y,
                        Math.min(
                            creep.speed * dt,
                            distance - creep.attackRange
                        )
                    );
                } else if (creep.attackTimer <= 0) {
                    creep.pendingTarget = target;
                    creep.attackWindup = creep.attackPoint;
                    creep.attackTimer = creep.attackCooldown;
                    creep.attackAnimTime = 0;
                    creep.attackAnimActive = true;
                }

                creep.moving = Math.hypot(
                    creep.x - beforeX,
                    creep.y - beforeY
                ) > 0.01;
            } else {
                const enemySpawn = creep.team === Config.teams.ally
                    ? Config.spawns.red
                    : Config.spawns.blue;
                const beforeX = creep.x;
                const beforeY = creep.y;

                setCreepFacing(creep, enemySpawn.x - creep.x);

                moveToward(
                    creep,
                    enemySpawn.x,
                    Config.world.laneY,
                    creep.speed * dt
                );

                creep.moving = Math.hypot(
                    creep.x - beforeX,
                    creep.y - beforeY
                ) > 0.01;
            }

            clampCreep(creep);
        }

        separateCreeps(state);

        for (let i = state.creeps.length - 1; i >= 0; i--) {
            if (state.creeps[i].dead || state.creeps[i].hp <= 0) {
                state.creeps.splice(i, 1);
            }
        }
    }

    global.LHT.Creeps = {
        createCreep: createCreep,
        liveCount: liveCount,
        spawnWave: spawnWave,
        updateCreeps: updateCreeps
    };
})(window);
