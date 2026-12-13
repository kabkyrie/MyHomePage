(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;
    const Combat = global.LHT.Combat;

    const SLOTS = ["q", "w", "e", "r"];

    const HERO_ABILITIES = {
        anti_mage: {
            q: {
                id: "anti_mage_q",
                slot: "q",
                key: "Q",
                name: "Mana Break",
                type: "passive",
                typeLabel: "Пассивная",
                manaCost: 0,
                cooldown: 0,
                bonusDamage: 8,
                icon: "anti_mage_mana_break.png",
                color: "#b06cff",
                description:
                    "Каждая обычная атака Anti-Mage наносит " +
                    "дополнительно 8 урона."
            },
            w: {
                id: "anti_mage_w",
                slot: "w",
                key: "W",
                name: "Blink",
                type: "point",
                typeLabel: "Активная · перемещение",
                manaCost: 60,
                cooldown: 12,
                range: 320,
                icon: "anti_mage_blink.png",
                color: "#82a8ff",
                description:
                    "Телепортирует героя в выбранную точку " +
                    "в радиусе 320 мировых единиц."
            },
            e: {
                id: "anti_mage_e",
                slot: "e",
                key: "E",
                name: "Counterspell",
                type: "self",
                typeLabel: "Активная · защита",
                manaCost: 50,
                cooldown: 14,
                duration: 4,
                radius: 80,
                reflectDamage: 25,
                reflectRange: 260,
                icon: "anti_mage_counterspell.png",
                color: "#7fe6ff",
                description:
                    "На 4 секунды создаёт магический щит. Первый " +
                    "вражеский снаряд в радиусе 80 уничтожается, " +
                    "а ближайший вражеский крип получает 25 урона."
            },
            r: {
                id: "anti_mage_r",
                slot: "r",
                key: "R",
                name: "Mana Void",
                type: "creep",
                typeLabel: "Активная · направленный урон",
                manaCost: 90,
                cooldown: 30,
                missingHpFactor: 0.4,
                minDamage: 20,
                maxDamage: 90,
                icon: "anti_mage_mana_void.png",
                color: "#c88cff",
                description:
                    "Наносит урон одному крипу: 40% его недостающего " +
                    "HP, но не меньше 20 и не больше 90."
            }
        },
        terrorblade: {
            q: {
                id: "terrorblade_q",
                slot: "q",
                key: "Q",
                name: "Reflection",
                type: "creep",
                typeLabel: "Активная · периодический урон",
                manaCost: 60,
                cooldown: 14,
                duration: 4,
                tickInterval: 1,
                tickDamage: 10,
                maxTicks: 4,
                enemyOnly: true,
                icon: "terrorblade_reflection.png",
                color: "#d86cff",
                description:
                    "Создаёт демоническое отражение вражеского крипа. " +
                    "Наносит 10 урона раз в секунду, до 4 ударов."
            },
            w: {
                id: "terrorblade_w",
                slot: "w",
                key: "W",
                name: "Conjure Image",
                type: "self",
                typeLabel: "Активная · иллюзия",
                manaCost: 80,
                cooldown: 18,
                duration: 8,
                attackInterval: 1.5,
                illusionDamage: 9,
                icon: "terrorblade_conjure_image.png",
                color: "#c88cff",
                description:
                    "Создаёт полупрозрачную иллюзию на 8 секунд. " +
                    "Иллюзия бьёт выбранного врага каждые 1.5 секунды " +
                    "на 9 урона."
            },
            e: {
                id: "terrorblade_e",
                slot: "e",
                key: "E",
                name: "Metamorphosis",
                type: "self",
                typeLabel: "Активная · трансформация",
                manaCost: 75,
                cooldown: 25,
                duration: 8,
                demonDamage: 55,
                rangeBonus: 80,
                icon: "terrorblade_metamorphosis.png",
                color: "#ff6b6b",
                description:
                    "Демоническая форма на 8 секунд: урон 55, " +
                    "дальность атаки +80."
            },
            r: {
                id: "terrorblade_r",
                slot: "r",
                key: "R",
                name: "Sunder",
                type: "creep",
                typeLabel: "Активная · обмен здоровьем",
                manaCost: 100,
                cooldown: 30,
                hpPercent: 0.25,
                icon: "terrorblade_sunder.png",
                color: "#ff5a5a",
                description:
                    "Отнимает у цели 25% текущего HP и восстанавливает " +
                    "Terrorblade столько же HP."
            }
        }
    };

    const BY_ID = {};

    Object.keys(HERO_ABILITIES).forEach(function (heroId) {
        SLOTS.forEach(function (slot) {
            const ability = HERO_ABILITIES[heroId][slot];

            BY_ID[ability.id] = ability;
        });
    });

    function createState() {
        return {
            cooldowns: {},
            counterspell: {
                remaining: 0,
                consumed: false
            },
            metamorphosis: {
                remaining: 0
            },
            reflections: [],
            illusions: []
        };
    }

    function ensureState(state) {
        if (!state) return null;
        if (!state.abilities) {
            state.abilities = createState();
        }

        return state.abilities;
    }

    function getAbility(heroOrId, slot) {
        const heroId = typeof heroOrId === "string"
            ? heroOrId
            : heroOrId && heroOrId.id;
        const set = HERO_ABILITIES[heroId];

        return set && set[slot] ? Object.assign({}, set[slot]) : null;
    }

    function getAbilityById(abilityId) {
        const ability = BY_ID[abilityId];

        return ability ? Object.assign({}, ability) : null;
    }

    function getHeroAbilities(hero) {
        return SLOTS.map(function (slot) {
            return getAbility(hero, slot);
        }).filter(Boolean);
    }

    function fail(message, code) {
        return {
            ok: false,
            message: message,
            code: code || "error"
        };
    }

    function heroSource(state, abilityId) {
        return {
            kind: "hero",
            team: state.hero.team,
            heroId: state.hero.id,
            ability: abilityId
        };
    }

    function isValidCreep(state, target) {
        return !!(
            target &&
            target.kind === "creep" &&
            !target.dead &&
            target.hp > 0 &&
            state.creeps.indexOf(target) !== -1
        );
    }

    function isEnemyCreep(state, target) {
        return isValidCreep(state, target) &&
            target.team !== state.hero.team;
    }

    function nearestEnemyCreep(state, x, y, maxRange, ignored) {
        let nearest = null;
        let nearestDistance = Infinity;

        for (const creep of state.creeps) {
            if (
                creep === ignored ||
                creep.dead ||
                creep.hp <= 0 ||
                creep.team === state.hero.team
            ) {
                continue;
            }

            const distance = Math.hypot(creep.x - x, creep.y - y);

            if (
                (maxRange === undefined || distance <= maxRange) &&
                distance < nearestDistance
            ) {
                nearest = creep;
                nearestDistance = distance;
            }
        }

        return nearest;
    }

    function addEffect(state, effect) {
        state.effects.push(effect);
    }

    function addFloatingText(state, x, y, text, color) {
        state.floatingTexts.push({
            x: x,
            y: y,
            text: text,
            color: color,
            offsetX: 0,
            offsetY: 0,
            age: 0,
            duration: 1.1
        });
    }

    function validateTarget(state, ability, target) {
        const hero = state.hero;

        if (ability.type === "point") {
            if (
                !target ||
                !Number.isFinite(target.x) ||
                !Number.isFinite(target.y)
            ) {
                return fail("Укажите точку", "target");
            }

            const margin = Config.hero.clampMargin;

            if (
                target.x < margin ||
                target.y < margin ||
                target.x > Config.world.width - margin ||
                target.y > Config.world.height - margin
            ) {
                return fail("Точка за пределами карты", "bounds");
            }

            if (
                Math.hypot(target.x - hero.x, target.y - hero.y) >
                ability.range
            ) {
                return fail("Слишком далеко", "range");
            }

            return { ok: true };
        }

        if (ability.type === "creep") {
            if (!isValidCreep(state, target)) {
                return fail("Нужна цель", "target");
            }

            if (
                ability.enemyOnly &&
                target.team === state.hero.team
            ) {
                return fail("Нужен вражеский крип", "target");
            }

            return { ok: true };
        }

        return { ok: true };
    }

    function canCast(state, abilityId, target) {
        if (!state || !state.hero) {
            return fail("Герой не выбран", "hero");
        }

        const ability = BY_ID[abilityId];

        if (!ability) {
            return fail("Способность не найдена", "ability");
        }

        if (ability.type === "passive") {
            return fail("Пассивная способность", "passive");
        }

        const abilityState = ensureState(state);
        const cooldown = abilityState.cooldowns[abilityId] || 0;

        if (cooldown > 0) {
            return fail(
                "Перезарядка: " + Math.ceil(cooldown) + "с",
                "cooldown"
            );
        }

        if ((state.hero.mana || 0) < ability.manaCost) {
            return fail("Недостаточно маны", "mana");
        }

        if (target !== undefined && target !== null) {
            const targetCheck = validateTarget(state, ability, target);

            if (!targetCheck.ok) {
                return targetCheck;
            }
        }

        return { ok: true };
    }

    function cast(state, abilityId, target) {
        const check = canCast(state, abilityId, target);

        if (!check.ok) {
            return check;
        }

        const ability = BY_ID[abilityId];
        const hero = state.hero;
        const abilityState = ensureState(state);

        hero.mana = Math.max(0, (hero.mana || 0) - ability.manaCost);

        if (ability.cooldown > 0) {
            abilityState.cooldowns[abilityId] = ability.cooldown;
        }

        if (abilityId === "anti_mage_w") {
            castBlink(state, ability, target);
        } else if (abilityId === "anti_mage_e") {
            castCounterspell(state, ability);
        } else if (abilityId === "anti_mage_r") {
            castManaVoid(state, ability, target);
        } else if (abilityId === "terrorblade_q") {
            castReflection(state, ability, target);
        } else if (abilityId === "terrorblade_w") {
            castConjureImage(state, ability);
        } else if (abilityId === "terrorblade_e") {
            castMetamorphosis(state, ability);
        } else if (abilityId === "terrorblade_r") {
            castSunder(state, ability, target);
        }

        return {
            ok: true,
            abilityId: abilityId,
            manaCost: ability.manaCost,
            cooldown: ability.cooldown
        };
    }

    function castBlink(state, ability, point) {
        const hero = state.hero;
        const fromX = hero.x;
        const fromY = hero.y;

        hero.x = point.x;
        hero.y = point.y;
        hero.moveTarget = null;
        hero.attackTarget = null;
        hero.windup = 0;
        hero.pendingTarget = null;
        hero.attackAnimActive = false;
        hero.attackAnimTime = 0;
        hero.facing = point.x < fromX ? -1 : 1;
        hero.direction = point.x < fromX ? "left" : "right";

        addEffect(state, {
            type: "blink_out",
            x: fromX,
            y: fromY,
            team: hero.team,
            age: 0,
            duration: 0.45
        });
        addEffect(state, {
            type: "blink_in",
            x: hero.x,
            y: hero.y,
            team: hero.team,
            age: 0,
            duration: 0.45
        });
    }

    function castCounterspell(state, ability) {
        const abilityState = ensureState(state);

        abilityState.counterspell.remaining = ability.duration;
        abilityState.counterspell.consumed = false;

        addEffect(state, {
            type: "counterspell_cast",
            x: state.hero.x,
            y: state.hero.y,
            team: state.hero.team,
            age: 0,
            duration: 0.6
        });
    }

    function castManaVoid(state, ability, target) {
        const missing = Math.max(0, target.maxHp - target.hp);
        const damage = Math.min(
            ability.maxDamage,
            Math.max(ability.minDamage, missing * ability.missingHpFactor)
        );
        const source = heroSource(state, ability.id);

        addEffect(state, {
            type: "mana_void",
            x1: state.hero.x,
            y1: state.hero.y,
            x2: target.x,
            y2: target.y,
            team: state.hero.team,
            age: 0,
            duration: 0.55
        });

        Combat.applyDamage(state, target, damage, source);
        addFloatingText(
            state,
            target.x,
            target.y - 38,
            "-" + Math.round(damage),
            "#c88cff"
        );
    }

    function castReflection(state, ability, target) {
        const abilityState = ensureState(state);

        abilityState.reflections = abilityState.reflections.filter(
            function (reflection) {
                return reflection.target !== target;
            }
        );
        abilityState.reflections.push({
            target: target,
            remaining: ability.duration,
            tickTimer: ability.tickInterval,
            hits: 0,
            abilityId: ability.id
        });

        addEffect(state, {
            type: "reflection_cast",
            x: target.x,
            y: target.y,
            team: state.hero.team,
            age: 0,
            duration: 0.7
        });
    }

    function castConjureImage(state, ability) {
        const hero = state.hero;
        const abilityState = ensureState(state);
        const side = hero.facing < 0 ? 1 : -1;
        const margin = Config.hero.clampMargin;
        const x = Math.max(
            margin,
            Math.min(
                Config.world.width - margin,
                hero.x + side * 90
            )
        );
        const y = Math.max(
            margin,
            Math.min(
                Config.world.height - margin,
                hero.y + 8
            )
        );
        const target = isEnemyCreep(state, hero.attackTarget)
            ? hero.attackTarget
            : nearestEnemyCreep(state, x, y);

        abilityState.illusions = [{
            id: "terrorblade",
            x: x,
            y: y,
            direction: target && target.x < x ? "left" : "right",
            facing: target && target.x < x ? -1 : 1,
            moving: false,
            attackAnimActive: false,
            attackAnimTime: 0,
            attackPoint: 0.35,
            target: target,
            remaining: ability.duration,
            attackTimer: 0
        }];

        addEffect(state, {
            type: "illusion_spawn",
            x: x,
            y: y,
            team: hero.team,
            age: 0,
            duration: 0.6
        });
    }

    function castMetamorphosis(state, ability) {
        const hero = state.hero;
        const abilityState = ensureState(state);

        if (hero.baseDamage === undefined) {
            hero.baseDamage = hero.damage;
        }
        if (hero.baseAttackRange === undefined) {
            hero.baseAttackRange = hero.attackRange;
        }

        hero.metamorphosisActive = true;
        hero.damage = ability.demonDamage;
        hero.attackRange = hero.baseAttackRange + ability.rangeBonus;
        abilityState.metamorphosis.remaining = ability.duration;

        addEffect(state, {
            type: "metamorphosis_cast",
            x: hero.x,
            y: hero.y,
            team: hero.team,
            age: 0,
            duration: 0.7
        });
    }

    function endMetamorphosis(state) {
        const hero = state.hero;
        const abilityState = ensureState(state);

        if (!hero || !hero.metamorphosisActive) return;

        hero.metamorphosisActive = false;
        hero.damage = hero.baseDamage !== undefined
            ? hero.baseDamage
            : hero.damage;
        hero.attackRange = hero.baseAttackRange !== undefined
            ? hero.baseAttackRange
            : hero.attackRange;
        abilityState.metamorphosis.remaining = 0;

        addEffect(state, {
            type: "metamorphosis_end",
            x: hero.x,
            y: hero.y,
            team: hero.team,
            age: 0,
            duration: 0.5
        });
    }

    function castSunder(state, ability, target) {
        const amount = target.hp * ability.hpPercent;
        const source = heroSource(state, ability.id);

        addEffect(state, {
            type: "sunder",
            x1: state.hero.x,
            y1: state.hero.y,
            x2: target.x,
            y2: target.y,
            team: state.hero.team,
            age: 0,
            duration: 0.65
        });

        Combat.applyDamage(state, target, amount, source);
        state.hero.hp = Math.min(
            state.hero.maxHp,
            state.hero.hp + amount
        );

        addFloatingText(
            state,
            target.x,
            target.y - 38,
            "-" + Math.round(amount),
            "#ff8a7a"
        );
        addFloatingText(
            state,
            state.hero.x,
            state.hero.y - 54,
            "+" + Math.round(amount),
            "#83f0b0"
        );
    }

    function updateReflectionTicks(state, dt) {
        const abilityState = ensureState(state);

        for (let i = abilityState.reflections.length - 1; i >= 0; i--) {
            const reflection = abilityState.reflections[i];
            const ability = BY_ID[reflection.abilityId];

            if (!ability) {
                abilityState.reflections.splice(i, 1);
                continue;
            }

            if (!isValidCreep(state, reflection.target)) {
                abilityState.reflections.splice(i, 1);
                continue;
            }

            reflection.remaining -= dt;
            reflection.tickTimer -= dt;

            while (
                reflection.tickTimer <= 0 &&
                reflection.hits < ability.maxTicks &&
                isValidCreep(state, reflection.target)
            ) {
                const target = reflection.target;

                Combat.applyDamage(
                    state,
                    target,
                    ability.tickDamage,
                    heroSource(state, ability.id)
                );

                addEffect(state, {
                    type: "reflection_tick",
                    x: target.x,
                    y: target.y,
                    team: state.hero.team,
                    age: 0,
                    duration: 0.35
                });

                reflection.hits += 1;
                reflection.tickTimer += ability.tickInterval;
            }

            if (
                reflection.remaining <= 0 ||
                reflection.hits >= ability.maxTicks ||
                !isValidCreep(state, reflection.target)
            ) {
                abilityState.reflections.splice(i, 1);
            }
        }
    }

    function updateIllusions(state, dt) {
        const abilityState = ensureState(state);

        for (let i = abilityState.illusions.length - 1; i >= 0; i--) {
            const illusion = abilityState.illusions[i];
            const ability = BY_ID.terrorblade_w;

            illusion.remaining -= dt;

            if (illusion.remaining <= 0) {
                abilityState.illusions.splice(i, 1);
                continue;
            }

            if (illusion.attackAnimActive) {
                illusion.attackAnimTime += dt;

                if (illusion.attackAnimTime >= illusion.attackPoint * 2.6) {
                    illusion.attackAnimActive = false;
                }
            }

            if (!isEnemyCreep(state, illusion.target)) {
                illusion.target = nearestEnemyCreep(
                    state,
                    illusion.x,
                    illusion.y
                );
            }

            if (illusion.target) {
                illusion.direction = illusion.target.x < illusion.x
                    ? "left"
                    : "right";
                illusion.facing = illusion.target.x < illusion.x ? -1 : 1;
            }

            illusion.attackTimer = Math.max(
                0,
                illusion.attackTimer - dt
            );

            if (illusion.target && illusion.attackTimer <= 0) {
                const target = illusion.target;

                addEffect(state, {
                    type: "illusion_attack",
                    x1: illusion.x,
                    y1: illusion.y - 24,
                    x2: target.x,
                    y2: target.y,
                    team: state.hero.team,
                    age: 0,
                    duration: 0.4
                });

                Combat.applyDamage(
                    state,
                    target,
                    ability.illusionDamage,
                    heroSource(state, ability.id)
                );

                illusion.attackTimer = ability.attackInterval;
                illusion.attackAnimActive = true;
                illusion.attackAnimTime = 0;
            }
        }
    }

    function updateCounterspell(state, dt) {
        const abilityState = ensureState(state);
        const shield = abilityState.counterspell;

        if (shield.remaining <= 0) return;

        const ability = BY_ID.anti_mage_e;
        const hero = state.hero;

        if (!shield.consumed) {
            for (let i = 0; i < state.projectiles.length; i++) {
                const projectile = state.projectiles[i];

                if (
                    !projectile.source ||
                    projectile.source.kind !== "creep" ||
                    projectile.source.team === hero.team
                ) {
                    continue;
                }

                const distance = Math.hypot(
                    projectile.x - hero.x,
                    projectile.y - hero.y
                );

                if (distance > ability.radius) continue;

                state.projectiles.splice(i, 1);
                shield.consumed = true;

                addEffect(state, {
                    type: "counterspell_intercept",
                    x: projectile.x,
                    y: projectile.y,
                    team: hero.team,
                    age: 0,
                    duration: 0.5
                });

                const target = nearestEnemyCreep(
                    state,
                    hero.x,
                    hero.y,
                    ability.reflectRange
                );

                if (target) {
                    addEffect(state, {
                        type: "counterspell_reflect",
                        x1: hero.x,
                        y1: hero.y,
                        x2: target.x,
                        y2: target.y,
                        team: hero.team,
                        age: 0,
                        duration: 0.5
                    });

                    Combat.applyDamage(
                        state,
                        target,
                        ability.reflectDamage,
                        heroSource(state, ability.id)
                    );
                }

                break;
            }
        }

        shield.remaining = Math.max(0, shield.remaining - dt);
    }

    function updateMetamorphosis(state, dt) {
        const abilityState = ensureState(state);

        if (abilityState.metamorphosis.remaining <= 0) return;

        abilityState.metamorphosis.remaining = Math.max(
            0,
            abilityState.metamorphosis.remaining - dt
        );

        if (abilityState.metamorphosis.remaining <= 0) {
            endMetamorphosis(state);
        }
    }

    function updateCooldowns(state, dt) {
        const abilityState = ensureState(state);

        Object.keys(abilityState.cooldowns).forEach(function (id) {
            const remaining = abilityState.cooldowns[id] || 0;

            if (remaining > 0) {
                abilityState.cooldowns[id] = Math.max(
                    0,
                    remaining - dt
                );
            }
        });
    }

    function update(state, dt) {
        if (!state || !state.hero || !(dt > 0)) return;

        const abilityState = ensureState(state);
        const hero = state.hero;

        if ((hero.maxMana || 0) > 0) {
            hero.mana = Math.min(
                hero.maxMana,
                (hero.mana || 0) + (hero.manaRegen || 0) * dt
            );
        }

        updateCooldowns(state, dt);
        updateCounterspell(state, dt);
        updateMetamorphosis(state, dt);
        updateReflectionTicks(state, dt);
        updateIllusions(state, dt);

        if (abilityState.metamorphosis.remaining <= 0 &&
            hero.metamorphosisActive) {
            endMetamorphosis(state);
        }
    }

    function getCooldown(state, abilityId) {
        if (!state || !state.abilities) return 0;

        return state.abilities.cooldowns[abilityId] || 0;
    }

    function getManaCost(state, abilityId) {
        const ability = BY_ID[abilityId];

        return ability ? ability.manaCost : 0;
    }

    function getRemaining(state, abilityId) {
        if (!state || !state.abilities) return 0;

        const abilityState = state.abilities;

        if (abilityId === "anti_mage_e") {
            return abilityState.counterspell.remaining;
        }

        if (abilityId === "terrorblade_e") {
            return abilityState.metamorphosis.remaining;
        }

        if (abilityId === "terrorblade_w") {
            return abilityState.illusions.reduce(function (max, illusion) {
                return Math.max(max, illusion.remaining);
            }, 0);
        }

        if (abilityId === "terrorblade_q") {
            return abilityState.reflections.reduce(function (max, reflection) {
                return Math.max(max, reflection.remaining);
            }, 0);
        }

        return 0;
    }

    function isActive(state, abilityId) {
        return getRemaining(state, abilityId) > 0;
    }

    function getActiveEffects(state) {
        if (!state || !state.abilities) return [];

        const list = [];
        const counterspell = getRemaining(state, "anti_mage_e");
        const metamorphosis = getRemaining(state, "terrorblade_e");
        const illusion = getRemaining(state, "terrorblade_w");
        const reflection = getRemaining(state, "terrorblade_q");

        if (counterspell > 0) {
            list.push({
                id: "anti_mage_e",
                name: "Counterspell",
                remaining: counterspell,
                color: "#7fe6ff"
            });
        }
        if (metamorphosis > 0) {
            list.push({
                id: "terrorblade_e",
                name: "Metamorphosis",
                remaining: metamorphosis,
                color: "#ff6b6b"
            });
        }
        if (illusion > 0) {
            list.push({
                id: "terrorblade_w",
                name: "Conjure Image",
                remaining: illusion,
                color: "#c88cff"
            });
        }
        if (reflection > 0) {
            list.push({
                id: "terrorblade_q",
                name: "Reflection",
                remaining: reflection,
                color: "#d86cff"
            });
        }

        return list;
    }

    function getAttackDamageBonus(state) {
        if (!state || !state.hero || state.hero.id !== "anti_mage") {
            return 0;
        }

        return HERO_ABILITIES.anti_mage.q.bonusDamage;
    }

    function showAttackBonus(state, target, bonus) {
        if (!bonus || !state || !state.hero) return;

        addEffect(state, {
            type: "mana_break",
            x: target.x,
            y: target.y,
            team: state.hero.team,
            age: 0,
            duration: 0.35
        });
        addFloatingText(
            state,
            target.x,
            target.y - 30,
            "+" + bonus,
            "#c88cff"
        );
    }

    global.LHT.Abilities = {
        createState: createState,
        getAbility: getAbility,
        getAbilityById: getAbilityById,
        getHeroAbilities: getHeroAbilities,
        canCast: canCast,
        cast: cast,
        update: update,
        getCooldown: getCooldown,
        getManaCost: getManaCost,
        getRemaining: getRemaining,
        isActive: isActive,
        getActiveEffects: getActiveEffects,
        getAttackDamageBonus: getAttackDamageBonus,
        showAttackBonus: showAttackBonus
    };
})(window);
