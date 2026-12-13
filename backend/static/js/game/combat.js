(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const LastHit = global.LHT.LastHit;

    function isValidCreepTarget(state, target) {
        return (
            target &&
            target.kind === "creep" &&
            !target.dead &&
            target.hp > 0 &&
            state.creeps.indexOf(target) !== -1
        );
    }

    function applyDamage(state, target, amount, source) {
        if (!isValidCreepTarget(state, target)) return false;

        const hpBefore = target.hp;

        target.hp = Math.max(0, target.hp - amount);
        target.hitFlash = 0.15;

        state.effects.push({
            type: "hit",
            x: target.x,
            y: target.y,
            team: target.team,
            age: 0,
            duration: 0.25
        });

        if (target.hp <= 0) {
            target.dead = true;
            LastHit.recordDeath(
                state,
                target,
                source,
                hpBefore
            );
        }

        return true;
    }

    function isValidProjectileTarget(state, target, source) {
        if (!isValidCreepTarget(state, target)) return false;

        if (!source) return false;

        if (source.kind === "hero") {
            return true;
        }

        if (source.kind === "creep") {
            return target.team !== source.team;
        }

        return false;
    }

    function createProjectile(state, options) {
        state.projectiles.push({
            x: options.x,
            y: options.y,
            target: options.target,
            source: options.source,
            damage: options.damage,
            speed: options.speed,
            radius: options.radius || 5,
            done: false
        });
    }

    function updateProjectiles(state, dt) {
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            const projectile = state.projectiles[i];

            if (
                projectile.done ||
                !isValidProjectileTarget(
                    state,
                    projectile.target,
                    projectile.source
                )
            ) {
                state.projectiles.splice(i, 1);
                continue;
            }

            const dx = projectile.target.x - projectile.x;
            const dy = projectile.target.y - projectile.y;
            const distance = Math.hypot(dx, dy);
            const step = projectile.speed * dt;
            const hitDistance = (
                step +
                projectile.radius +
                (projectile.target.radius || 0)
            );

            if (distance <= hitDistance) {
                applyDamage(
                    state,
                    projectile.target,
                    projectile.damage,
                    projectile.source
                );

                projectile.done = true;

                const index = state.projectiles.indexOf(projectile);

                if (index !== -1) {
                    state.projectiles.splice(index, 1);
                }

                continue;
            }

            if (distance > 0) {
                projectile.x += dx / distance * step;
                projectile.y += dy / distance * step;
            }
        }
    }

    global.LHT.Combat = {
        isValidCreepTarget: isValidCreepTarget,
        applyDamage: applyDamage,
        createProjectile: createProjectile,
        updateProjectiles: updateProjectiles
    };
})(window);
