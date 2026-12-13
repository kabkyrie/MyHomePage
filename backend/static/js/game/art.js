(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;
    const S = Config.spatialScale;

    function roundRect(ctx, x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);

        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + width - r, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        ctx.lineTo(x + width, y + height - r);
        ctx.quadraticCurveTo(
            x + width,
            y + height,
            x + width - r,
            y + height
        );
        ctx.lineTo(x + r, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function drawShadow(ctx, x, y, rx, ry) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawHealthBar(ctx, unit, width, offsetY, numeric) {
        const ratio = Math.max(0, unit.hp) / unit.maxHp;
        const x = unit.x - width / 2;
        const y = unit.y + offsetY;
        const color = ratio > 0.5
            ? "#66d98a"
            : ratio > 0.25
                ? "#e8c65a"
                : "#ef6d6d";
        const teamColor = unit.team === Config.teams.ally
            ? "#7fb5ff"
            : "#ff9a91";

        ctx.save();

        ctx.fillStyle = "rgba(8, 12, 17, 0.85)";
        roundRect(ctx, x - 2, y - 2, width + 4, 10, 4);
        ctx.fill();

        ctx.fillStyle = "#2a1c22";
        roundRect(ctx, x, y, width, 6, 3);
        ctx.fill();

        if (ratio > 0) {
            ctx.fillStyle = color;
            roundRect(ctx, x, y, width * ratio, 6, 3);
            ctx.fill();
        }

        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 1;
        roundRect(ctx, x - 1, y - 1, width + 2, 8, 4);
        ctx.stroke();

        if (numeric) {
            ctx.fillStyle = "#f4f8ff";
            ctx.font = "bold 11px Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.shadowColor = "#000000";
            ctx.shadowBlur = 3;
            ctx.fillText(
                `${Math.ceil(Math.max(0, unit.hp))}`,
                unit.x,
                y - 5
            );
        }

        ctx.restore();
    }

    function drawSelectionRing(ctx, unit, time, radius) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 7);

        ctx.save();
        ctx.strokeStyle = `rgba(255, 207, 90, ${0.35 + pulse * 0.25})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(unit.x, unit.y, radius + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "#ffcf5a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(unit.x, unit.y, radius + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    function drawCreep(ctx, creep, time, options) {
        const targetInfo = options || {};
        const selected = !!targetInfo.selected;
        const hero = targetInfo.hero;
        const denyThreshold = targetInfo.denyThreshold ||
            Config.economy.denyThreshold;
        const isBlue = creep.team === Config.teams.ally;
        const isRanged = creep.creepType === "ranged";
        const Sprites = global.LHT.Sprites;
        const spriteReady = !!(
            Sprites &&
            Sprites.canDrawCreep &&
            Sprites.canDrawCreep(creep)
        );
        const bodyColor = isBlue
            ? Config.colors.blue
            : Config.colors.red;
        const darkColor = isBlue
            ? Config.colors.blueDark
            : Config.colors.redDark;
        const lightColor = isBlue
            ? Config.colors.blueLight
            : Config.colors.redLight;
        const phase = time * (creep.moving ? 10 : 3) +
            creep.x * 0.02;
        const bob = Math.sin(phase) * (creep.moving ? 2 : 0.8);
        const attack = creep.attackFlash > 0
            ? creep.attackFlash / 0.12
            : 0;
        const facing = creep.target && creep.target.x < creep.x
            ? -1
            : 1;
        const outer = isRanged ? 13 : 16;
        const body = isRanged ? 10 : 12;

        if (spriteReady) {
            drawShadow(
                ctx,
                creep.x,
                creep.y + 1,
                isRanged ? 20 : 23,
                isRanged ? 6 : 7
            );
            Sprites.drawCreep(ctx, creep, time);
        }

        if (!spriteReady) {
        ctx.save();
        ctx.translate(creep.x, creep.y + bob);
        ctx.scale(facing, 1);
        ctx.scale(S, S);

        drawShadow(
            ctx,
            0,
            isRanged ? 10 : 12,
            isRanged ? 10 : 13,
            isRanged ? 4 : 6
        );

        if (!isRanged) {
            const stride = creep.moving ? Math.sin(phase) * 4 : 0;

            ctx.strokeStyle = darkColor;
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(-5, 7);
            ctx.lineTo(-6 + stride, 18);
            ctx.moveTo(5, 7);
            ctx.lineTo(6 - stride, 18);
            ctx.stroke();
        }

        ctx.fillStyle = darkColor;
        ctx.beginPath();
        ctx.arc(0, 0, outer, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.arc(0, 0, body, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = lightColor;
        ctx.beginPath();
        ctx.arc(-3, -4, isRanged ? 2.6 : 3.5, 0, Math.PI * 2);
        ctx.fill();

        if (isRanged) {
            ctx.strokeStyle = lightColor;
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(8, 9);
            ctx.lineTo(15, -15);
            ctx.stroke();

            ctx.save();
            ctx.shadowColor = lightColor;
            ctx.shadowBlur = 12;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(15, -16, 3 + attack * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            const swing = attack * 0.9;

            ctx.save();
            ctx.rotate(-0.25 + swing);
            ctx.strokeStyle = lightColor;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(7, 4);
            ctx.lineTo(21, -10);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = darkColor;
            ctx.strokeStyle = lightColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-12, -4);
            ctx.lineTo(-8, 9);
            ctx.lineTo(-18, 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        if (creep.attackFlash > 0 && creep.target) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, creep.attackFlash / 0.12);
            ctx.strokeStyle = lightColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(
                (creep.target.x - creep.x) * facing,
                creep.target.y - creep.y
            );
            ctx.stroke();
            ctx.restore();
        }

        if (creep.hitFlash > 0) {
            ctx.globalAlpha = Math.min(1, creep.hitFlash / 0.15);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, outer + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        ctx.restore();
        }

        if (spriteReady && creep.attackFlash > 0 && creep.target) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, creep.attackFlash / 0.12);
            ctx.strokeStyle = lightColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(creep.x, creep.y - 18);
            ctx.lineTo(creep.target.x, creep.target.y);
            ctx.stroke();
            ctx.restore();
        }

        if (spriteReady && creep.hitFlash > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, creep.hitFlash / 0.15);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(
                creep.x,
                creep.y - 24,
                isRanged ? 24 : 26,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.restore();
        }

        if (selected) {
            drawSelectionRing(
                ctx,
                creep,
                time,
                spriteReady ? (isRanged ? 29 : 32) : (outer + 8) * S
            );
        }

        const barWidth = spriteReady
            ? (isRanged ? 42 : 48)
            : (isRanged ? 42 : 48) * S;
        const barY = spriteReady
            ? -56
            : (isRanged ? -30 : -32) * S;

        drawHealthBar(
            ctx,
            creep,
            barWidth,
            barY,
            true
        );

        if (selected && hero) {
            drawTargetThreshold(
                ctx,
                creep,
                hero,
                barWidth,
                barY,
                denyThreshold,
                targetInfo.heroDamage
            );
        }
    }

    function drawTargetThreshold(
        ctx,
        creep,
        hero,
        width,
        offsetY,
        denyThreshold,
        heroDamage
    ) {
        const barX = creep.x - width / 2;
        const barY = creep.y + offsetY;
        const isEnemy = creep.team !== hero.team;
        const damage = typeof heroDamage === "number"
            ? heroDamage
            : hero.damage;
        const ratio = isEnemy
            ? Math.min(1, damage / creep.maxHp)
            : denyThreshold;
        const markerX = barX + width * ratio;
        const ready = isEnemy
            ? creep.hp <= damage
            : creep.hp / creep.maxHp <= denyThreshold;
        const label = isEnemy
            ? (ready ? "В ЗОНЕ LAST HIT" : "")
            : (ready ? "DENY ДОСТУПЕН" : "DENY НЕДОСТУПЕН");
        const color = isEnemy
            ? Config.colors.gold
            : (ready ? "#9ed4ff" : "#9b7777");

        ctx.save();

        ctx.strokeStyle = isEnemy
            ? Config.colors.gold
            : "#7fc4ff";
        ctx.lineWidth = 2 * S;
        ctx.beginPath();
        ctx.moveTo(markerX, barY - 2);
        ctx.lineTo(markerX, barY + 8 * S);
        ctx.stroke();

        if (label) {
            ctx.fillStyle = color;
            ctx.font = "bold " + (10 * S) + "px Arial, sans-serif";
            ctx.textAlign = "center";
            ctx.shadowColor = "#000000";
            ctx.shadowBlur = 3;
            ctx.fillText(label, creep.x, barY - 18 * S);
        }

        ctx.restore();
    }

    function drawProjectile(ctx, projectile, state, time) {
        const sourceTeam = projectile.source.team;
        let color = sourceTeam === Config.teams.ally
            ? "#8bc8ff"
            : "#ff9a8a";
        let trail = sourceTeam === Config.teams.ally
            ? "rgba(91, 156, 255, 0.25)"
            : "rgba(241, 107, 107, 0.25)";

        if (
            projectile.source.kind === "hero" &&
            state.hero
        ) {
            color = state.hero.lightColor;
            trail = "rgba(255, 207, 90, 0.22)";
        }

        const pulse = 1 + Math.sin(time * 18) * 0.12;

        ctx.save();
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.arc(
            projectile.x - 8 * S,
            projectile.y,
            projectile.radius * 0.9,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(
            projectile.x,
            projectile.y,
            projectile.radius * pulse,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(
            projectile.x,
            projectile.y,
            2.5 * S,
            0,
            Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
    }

    function drawEffect(ctx, effect, time) {
        const progress = effect.age / effect.duration;

        ctx.save();

        if (effect.type === "hit") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = effect.team === Config.teams.ally
                ? "#b9dcff"
                : "#ffc2bd";
            ctx.lineWidth = 2.5 * S;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                (6 + progress * 20) * S,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "death") {
            ctx.globalAlpha = 1 - progress;
            ctx.fillStyle = effect.team === Config.teams.ally
                ? "rgba(91, 156, 255, 0.35)"
                : "rgba(241, 107, 107, 0.35)";

            for (let i = 0; i < 7; i++) {
                const angle = i / 7 * Math.PI * 2 +
                    progress * 2.2;
                const distance = (8 + progress * 34) * S;

                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * distance,
                    effect.y + Math.sin(angle) * distance,
                    (3 - progress * 2) * S,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }

            ctx.strokeStyle = effect.team === Config.teams.ally
                ? "#7fb5ff"
                : "#ff9a91";
            ctx.lineWidth = 2 * S;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                (12 + progress * 26) * S,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "mana_break") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#c88cff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                8 + progress * 20,
                0,
                Math.PI * 2
            );
            ctx.stroke();

            ctx.fillStyle = "#e2b6ff";
            for (let i = 0; i < 6; i++) {
                const angle = i / 6 * Math.PI * 2 +
                    progress * 1.8;
                const distance = 6 + progress * 16;
                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * distance,
                    effect.y + Math.sin(angle) * distance,
                    2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (
            effect.type === "blink_out" ||
            effect.type === "blink_in"
        ) {
            const color = effect.type === "blink_out"
                ? "#82a8ff"
                : "#c8f2ff";

            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = color;
            ctx.shadowColor = color;
            ctx.shadowBlur = 12;

            for (let i = 0; i < 3; i++) {
                ctx.lineWidth = 2.5 - i * 0.5;
                ctx.beginPath();
                ctx.arc(
                    effect.x,
                    effect.y,
                    8 + progress * 30 + i * 5,
                    0,
                    Math.PI * 2
                );
                ctx.stroke();
            }

            ctx.fillStyle = "#e8fbff";
            for (let i = 0; i < 6; i++) {
                const angle = i / 6 * Math.PI * 2 +
                    progress * 3;
                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * (10 + progress * 22),
                    effect.y + Math.sin(angle) * (10 + progress * 22),
                    2.2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (effect.type === "counterspell_cast") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#7fe6ff";
            ctx.shadowColor = "#7fe6ff";
            ctx.shadowBlur = 14;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y - 24,
                30 + progress * 28,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#e8fdff";
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y - 24,
                22 + progress * 22,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "counterspell_intercept") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#d8fbff";
            ctx.fillStyle = "#7fe6ff";
            ctx.shadowColor = "#7fe6ff";
            ctx.shadowBlur = 16;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                5 + progress * 24,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            for (let i = 0; i < 7; i++) {
                const angle = i / 7 * Math.PI * 2;
                const distance = 4 + progress * 22;
                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * distance,
                    effect.y + Math.sin(angle) * distance,
                    2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (effect.type === "counterspell_reflect") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#9befff";
            ctx.shadowColor = "#7fe6ff";
            ctx.shadowBlur = 14;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1 - 20);
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();
            ctx.fillStyle = "#e8fdff";
            ctx.beginPath();
            ctx.arc(effect.x2, effect.y2, 4 + progress * 8, 0, Math.PI * 2);
            ctx.fill();
        } else if (effect.type === "mana_void") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#c88cff";
            ctx.shadowColor = "#a45cff";
            ctx.shadowBlur = 16;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1 - 24);
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();

            ctx.strokeStyle = "#e6c8ff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(
                effect.x2,
                effect.y2,
                10 + progress * 34,
                0,
                Math.PI * 2
            );
            ctx.stroke();

            ctx.fillStyle = "#f2e4ff";
            for (let i = 0; i < 8; i++) {
                const angle = i / 8 * Math.PI * 2 +
                    progress * 2.4;
                const distance = 8 + progress * 30;
                ctx.beginPath();
                ctx.arc(
                    effect.x2 + Math.cos(angle) * distance,
                    effect.y2 + Math.sin(angle) * distance,
                    2.4,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (effect.type === "reflection_cast") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#d86cff";
            ctx.shadowColor = "#ff4a8a";
            ctx.shadowBlur = 14;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                26 + progress * 26,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 80, 120, 0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                18 - progress * 8,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "reflection_tick") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#ff5a8a";
            ctx.fillStyle = "#d86cff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y,
                8 + progress * 18,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            for (let i = 0; i < 5; i++) {
                const angle = i / 5 * Math.PI * 2 + progress * 2;
                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * (7 + progress * 14),
                    effect.y + Math.sin(angle) * (7 + progress * 14),
                    1.8,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (effect.type === "illusion_spawn") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#c88cff";
            ctx.shadowColor = "#b06cff";
            ctx.shadowBlur = 14;
            ctx.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.arc(
                    effect.x,
                    effect.y - 30,
                    16 + progress * 24 + i * 6,
                    0,
                    Math.PI * 2
                );
                ctx.stroke();
            }
            ctx.fillStyle = "#e6ccff";
            for (let i = 0; i < 7; i++) {
                const angle = i / 7 * Math.PI * 2 + progress * 4;
                const distance = 10 + progress * 22;
                ctx.beginPath();
                ctx.arc(
                    effect.x + Math.cos(angle) * distance,
                    effect.y - 30 + Math.sin(angle) * distance,
                    2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else if (effect.type === "illusion_attack") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#c88cff";
            ctx.shadowColor = "#b06cff";
            ctx.shadowBlur = 12;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1);
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();
            ctx.fillStyle = "#f0dcff";
            ctx.beginPath();
            ctx.arc(effect.x2, effect.y2, 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (effect.type === "metamorphosis_cast") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#ff4b4b";
            ctx.shadowColor = "#ff6b3a";
            ctx.shadowBlur = 18;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y - 24,
                24 + progress * 44,
                0,
                Math.PI * 2
            );
            ctx.stroke();
            ctx.strokeStyle = "#ffb066";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y - 24,
                16 + progress * 30,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "metamorphosis_end") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#ff8a6a";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(
                effect.x,
                effect.y - 24,
                12 + progress * 30,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        } else if (effect.type === "sunder") {
            ctx.globalAlpha = 1 - progress;
            ctx.strokeStyle = "#ff4b4b";
            ctx.shadowColor = "#ff4b4b";
            ctx.shadowBlur = 16;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1 - 20);
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();
            ctx.strokeStyle = "#ffd0a8";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(effect.x1, effect.y1 - 20);
            ctx.lineTo(effect.x2, effect.y2);
            ctx.stroke();
            ctx.fillStyle = "#ffe6cc";
            ctx.beginPath();
            ctx.arc(effect.x1, effect.y1 - 20, 4 + progress * 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(effect.x2, effect.y2, 4 + progress * 5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    let portraitId = 0;

    function heroPortrait(heroId) {
        const uid = `p${++portraitId}`;

        if (heroId === "terrorblade") {
            return `
                <svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Terrorblade">
                    <defs>
                        <linearGradient id="${uid}TbSky" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stop-color="#24102f"/>
                            <stop offset="1" stop-color="#7a122b"/>
                        </linearGradient>
                        <linearGradient id="${uid}TbWing" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stop-color="#511b72"/>
                            <stop offset="1" stop-color="#a0224a"/>
                        </linearGradient>
                        <linearGradient id="${uid}TbBlade" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0" stop-color="#ffffff"/>
                            <stop offset="1" stop-color="#c88cff"/>
                        </linearGradient>
                    </defs>
                    <rect width="120" height="150" rx="12" fill="url(#${uid}TbSky)"/>
                    <circle cx="60" cy="58" r="40" fill="#b06cff" opacity="0.16"/>
                    <path d="M60 43L13 17L33 70L9 110L57 91Z" fill="url(#${uid}TbWing)" stroke="#d89cff" stroke-width="2"/>
                    <path d="M60 43L107 17L87 70L111 110L63 91Z" fill="url(#${uid}TbWing)" stroke="#d89cff" stroke-width="2"/>
                    <path d="M23 121L80 30" stroke="#2b153d" stroke-width="8" stroke-linecap="round"/>
                    <path d="M23 121L80 30" stroke="url(#${uid}TbBlade)" stroke-width="4" stroke-linecap="round"/>
                    <path d="M97 121L40 30" stroke="#2b153d" stroke-width="8" stroke-linecap="round"/>
                    <path d="M97 121L40 30" stroke="url(#${uid}TbBlade)" stroke-width="4" stroke-linecap="round"/>
                    <path d="M15 118L31 118M89 118L105 118" stroke="#ffcf5a" stroke-width="3" stroke-linecap="round"/>
                    <path d="M43 58L29 31L51 48Z" fill="#2b153d" stroke="#ff9a8a" stroke-width="2"/>
                    <path d="M77 58L91 31L69 48Z" fill="#2b153d" stroke="#ff9a8a" stroke-width="2"/>
                    <path d="M60 42L77 58L69 88L60 102L51 88L43 58Z" fill="#452068" stroke="#d9b6f4" stroke-width="2"/>
                    <path d="M48 60L59 55L55 67Z" fill="#ff9a8a"/>
                    <path d="M72 60L61 55L65 67Z" fill="#ff9a8a"/>
                    <circle cx="60" cy="76" r="5" fill="#c88cff" opacity="0.85"/>
                </svg>
            `;
        }

        return `
            <svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Anti-Mage">
                <defs>
                    <linearGradient id="${uid}AmSky" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stop-color="#172545"/>
                        <stop offset="1" stop-color="#43206d"/>
                    </linearGradient>
                    <linearGradient id="${uid}AmArmor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stop-color="#91b9ff"/>
                        <stop offset="1" stop-color="#44318a"/>
                    </linearGradient>
                    <linearGradient id="${uid}AmBlade" x1="0" y1="1" x2="1" y2="0">
                        <stop offset="0" stop-color="#7fa9ff"/>
                        <stop offset="1" stop-color="#ffffff"/>
                    </linearGradient>
                </defs>
                <rect width="120" height="150" rx="12" fill="url(#${uid}AmSky)"/>
                <circle cx="60" cy="58" r="38" fill="#9d7bff" opacity="0.18"/>
                <path d="M22 124L83 25" stroke="#162033" stroke-width="9" stroke-linecap="round"/>
                <path d="M22 124L83 25" stroke="url(#${uid}AmBlade)" stroke-width="5" stroke-linecap="round"/>
                <path d="M98 124L37 25" stroke="#162033" stroke-width="9" stroke-linecap="round"/>
                <path d="M98 124L37 25" stroke="url(#${uid}AmBlade)" stroke-width="5" stroke-linecap="round"/>
                <path d="M14 121L30 121M90 121L106 121" stroke="#d9a94a" stroke-width="3" stroke-linecap="round"/>
                <path d="M38 78L18 62L34 58L49 70Z" fill="#3b2b78" stroke="#8fb7ff" stroke-width="2"/>
                <path d="M82 78L102 62L86 58L71 70Z" fill="#3b2b78" stroke="#8fb7ff" stroke-width="2"/>
                <path d="M60 48L77 68L69 96L60 108L51 96L43 68Z" fill="url(#${uid}AmArmor)" stroke="#cfe0ff" stroke-width="2"/>
                <path d="M52 48L60 40L68 48L67 61L53 61Z" fill="#d9e8ff"/>
                <path d="M50 53L58 50L56 58Z" fill="#34216f"/>
                <path d="M70 53L62 50L64 58Z" fill="#34216f"/>
                <circle cx="60" cy="76" r="7" fill="#9d7bff" stroke="#e6d7ff" stroke-width="2"/>
                <path d="M44 68L36 86M76 68L84 86" stroke="#cfe0ff" stroke-width="2" opacity="0.7"/>
            </svg>
        `;
    }

    global.LHT.Art = {
        drawCreep: drawCreep,
        drawProjectile: drawProjectile,
        drawEffect: drawEffect,
        heroPortrait: heroPortrait
    };
})(window);
