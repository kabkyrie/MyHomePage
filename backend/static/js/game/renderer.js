(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;
    const Art = global.LHT.Art;
    const Tilemap = global.LHT.Tilemap;
    const Sprites = global.LHT.Sprites;
    const Abilities = global.LHT.Abilities;

    function drawFloatingTexts(ctx, state) {
        for (const item of state.floatingTexts) {
            const progress = item.age / item.duration;
            const alpha = Math.max(0, 1 - progress);

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = "bold 17px Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 4;
            ctx.strokeStyle = "rgba(5, 8, 12, 0.85)";
            ctx.strokeText(
                item.text,
                item.x + (item.offsetX || 0),
                item.y + (item.offsetY || 0) - progress * 34
            );
            ctx.fillStyle = item.color;
            ctx.fillText(
                item.text,
                item.x + (item.offsetX || 0),
                item.y + (item.offsetY || 0) - progress * 34
            );
            ctx.restore();
        }
    }

    function drawIllusions(ctx, state, time) {
        if (!state.abilities || !state.abilities.illusions) return;

        for (const illusion of state.abilities.illusions) {
            if (!Sprites || !Sprites.isReadyFor(illusion.id)) continue;

            ctx.save();
            ctx.globalAlpha = 0.46;
            Sprites.drawHero(ctx, illusion, time);
            ctx.restore();
        }
    }

    function drawHeroAuras(ctx, state, time) {
        const hero = state.hero;

        if (!hero || !Abilities) return;

        if (Abilities.isActive(state, "anti_mage_e")) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 10);

            ctx.save();
            ctx.globalAlpha = 0.65 + pulse * 0.25;
            ctx.strokeStyle = "#7fe6ff";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(
                hero.x,
                hero.y - 24,
                38 + pulse * 5,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.strokeStyle = "rgba(126, 230, 255, 0.35)";
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.arc(
                hero.x,
                hero.y - 24,
                44 + pulse * 5,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.restore();
        }

        if (Abilities.isActive(state, "terrorblade_e")) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 12);

            ctx.save();
            ctx.globalAlpha = 0.55 + pulse * 0.3;
            ctx.strokeStyle = "#ff4b4b";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(
                hero.x,
                hero.y - 30,
                45 + pulse * 7,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 150, 70, 0.35)";
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(
                hero.x,
                hero.y - 30,
                53 + pulse * 7,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.restore();
        }
    }

    function findCreepAt(state, point) {
        let best = null;
        let bestDistance = Config.pick.radius;

        for (const creep of state.creeps) {
            if (creep.dead || creep.hp <= 0) continue;

            const distance = Math.hypot(
                creep.x - point.x,
                creep.y - point.y
            );

            if (distance < bestDistance) {
                best = creep;
                bestDistance = distance;
            }
        }

        return best;
    }

    function drawTargeting(ctx, state, time) {
        if (!state.targeting || !state.hero || !Abilities) return;

        const ability = Abilities.getAbilityById(
            state.targeting.abilityId
        );

        if (!ability) return;

        const hero = state.hero;
        const pointer = state.pointerWorld;

        ctx.save();

        if (state.targeting.mode === "point") {
            const pulse = 0.5 + 0.5 * Math.sin(time * 8);

            ctx.setLineDash([8, 8]);
            ctx.lineWidth = 2;
            ctx.strokeStyle = "rgba(130, 168, 255, 0.4)";
            ctx.beginPath();
            ctx.arc(hero.x, hero.y, ability.range, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            if (pointer) {
                const distance = Math.hypot(
                    pointer.x - hero.x,
                    pointer.y - hero.y
                );
                const margin = Config.hero.clampMargin;
                const inside = pointer.x >= margin &&
                    pointer.y >= margin &&
                    pointer.x <= Config.world.width - margin &&
                    pointer.y <= Config.world.height - margin;
                const valid = distance <= ability.range && inside;
                const color = valid ? "#8bd8ff" : "#ff7b7b";

                ctx.strokeStyle = color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(
                    pointer.x,
                    pointer.y,
                    20 + pulse * 4,
                    0,
                    Math.PI * 2
                );
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(hero.x, hero.y);
                ctx.lineTo(pointer.x, pointer.y);
                ctx.stroke();
            }
        } else if (state.targeting.mode === "creep" && pointer) {
            const target = findCreepAt(state, pointer);

            if (target) {
                ctx.strokeStyle = ability.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(target.x, target.y, 36, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(hero.x, hero.y);
                ctx.lineTo(target.x, target.y);
                ctx.stroke();
            } else {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(pointer.x, pointer.y, 14, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    function draw(ctx, state, view, time, camera) {
        const zoom = camera.zoom || Config.camera.minZoom;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        ctx.setTransform(
            zoom,
            0,
            0,
            zoom,
            -camera.x * zoom,
            -camera.y * zoom
        );

        Tilemap.draw(ctx, camera);

        for (const creep of state.creeps) {
            if (creep.dead || creep.hp <= 0) continue;

            Art.drawCreep(
                ctx,
                creep,
                time,
                {
                    selected: state.hero &&
                        state.hero.attackTarget === creep,
                    hero: state.hero,
                    heroDamage: state.hero
                        ? state.hero.damage + (
                            Abilities
                                ? Abilities.getAttackDamageBonus(state)
                                : 0
                        )
                        : 0,
                    denyThreshold: Config.economy.denyThreshold
                }
            );
        }

        drawIllusions(ctx, state, time);

        if (state.hero) {
            if (Sprites && Sprites.isReadyFor(state.hero.id)) {
                Sprites.drawHero(ctx, state.hero, time);
            }
        }

        drawHeroAuras(ctx, state, time);

        for (const projectile of state.projectiles) {
            Art.drawProjectile(ctx, projectile, state, time);
        }

        for (const effect of state.effects) {
            Art.drawEffect(ctx, effect, time);
        }

        drawTargeting(ctx, state, time);
        drawFloatingTexts(ctx, state);
    }

    global.LHT.Renderer = {
        draw: draw
    };
})(window);
