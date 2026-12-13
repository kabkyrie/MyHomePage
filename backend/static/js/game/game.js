(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;
    const Heroes = global.LHT.Heroes;
    const Creeps = global.LHT.Creeps;
    const Combat = global.LHT.Combat;
    const LastHit = global.LHT.LastHit;
    const Renderer = global.LHT.Renderer;
    const Art = global.LHT.Art;
    const ResultsStore = global.LHT.ResultsStore;
    const Camera = global.LHT.Camera;
    const Tilemap = global.LHT.Tilemap;
    const Sprites = global.LHT.Sprites;
    const Abilities = global.LHT.Abilities;

    const canvas = document.getElementById("lht-canvas");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const mapUrl = canvas.dataset.mapUrl ||
        "/static/assets/lht/maps/lane_forest.json";
    const antiMageIdleUrl = canvas.dataset.antiMageSprite ||
        "/static/assets/lht/sprites/heroes/anti_mage/anti_mage_idle_4dir.png";
    const antiMageWalkUrl = canvas.dataset.antiMageWalk ||
        "/static/assets/lht/sprites/heroes/anti_mage/anti_mage_walk_4dir.png";
    const antiMageAttackUrl = canvas.dataset.antiMageAttack ||
        "/static/assets/lht/sprites/heroes/anti_mage/anti_mage_attack_4dir.png";
    const terrorbladeIdleUrl = canvas.dataset.terrorbladeSprite ||
        "/static/assets/lht/sprites/heroes/terrorblade/terrorblade_idle_4dir.png";
    const terrorbladeWalkUrl = canvas.dataset.terrorbladeWalk ||
        "/static/assets/lht/sprites/heroes/terrorblade/terrorblade_walk_4dir.png";
    const terrorbladeAttackUrl = canvas.dataset.terrorbladeAttack ||
        "/static/assets/lht/sprites/heroes/terrorblade/terrorblade_attack_4dir.png";
    const terrorbladeMetamorphosisUrl =
        canvas.dataset.terrorbladeMetamorphosis ||
        "/static/assets/lht/sprites/heroes/terrorblade/" +
        "terrorblade_metamorphosis_4dir.png";
    const creepSpriteBase = canvas.dataset.creepSprites ||
        "/static/assets/lht/sprites/creeps";
    const abilityIconBase = canvas.dataset.abilitiesBase ||
        "/static/assets/lht/sprites/abilities";

    const creepSources = {};

    for (const type of ["melee", "ranged"]) {
        for (const team of ["blue", "red"]) {
            const key = team + "_" + type;

            creepSources[key] = {
                idle: `${creepSpriteBase}/${type}/${team}_${type}_idle_lr.png`,
                walk: `${creepSpriteBase}/${type}/${team}_${type}_walk_lr.png`,
                attack: `${creepSpriteBase}/${type}/${team}_${type}_attack_lr.png`
            };
        }
    }

    const elements = {
        menu: document.getElementById("lht-menu"),
        heroCards: document.getElementById("lht-hero-cards"),
        hud: document.getElementById("lht-hud"),
        info: document.getElementById("lht-info"),
        wave: document.getElementById("lht-wave"),
        waveTimer: document.getElementById("lht-wave-timer"),
        targetName: document.getElementById("lht-target-name"),
        targetHp: document.getElementById("lht-target-hp"),
        heroDamage: document.getElementById("lht-hero-damage"),
        heroRange: document.getElementById("lht-hero-range"),
        targetState: document.getElementById("lht-target-state"),
        heroName: document.getElementById("lht-hero-name"),
        heroAvatar: document.getElementById("lht-hero-avatar"),
        hpFill: document.getElementById("lht-hp-fill"),
        hpValue: document.getElementById("lht-hp-value"),
        lastHits: document.getElementById("lht-last-hits"),
        denies: document.getElementById("lht-denies"),
        missed: document.getElementById("lht-missed"),
        gold: document.getElementById("lht-gold"),
        creeps: document.getElementById("lht-creeps"),
        attackSpeed: document.getElementById("lht-attack-speed"),
        pauseButton: document.getElementById("lht-pause-button"),
        finishButton: document.getElementById("lht-finish-button"),
        pause: document.getElementById("lht-pause"),
        resume: document.getElementById("lht-resume"),
        restart: document.getElementById("lht-restart"),
        pauseFinish: document.getElementById("lht-pause-finish"),
        pauseMenu: document.getElementById("lht-pause-menu"),
        result: document.getElementById("lht-result"),
        resultHero: document.getElementById("lht-result-hero"),
        resultDuration: document.getElementById("lht-result-duration"),
        resultLastHits: document.getElementById("lht-result-last-hits"),
        resultDenies: document.getElementById("lht-result-denies"),
        resultMissed: document.getElementById("lht-result-missed"),
        resultGold: document.getElementById("lht-result-gold"),
        resultAttacks: document.getElementById("lht-result-attacks"),
        resultKills: document.getElementById("lht-result-kills"),
        resultRate: document.getElementById("lht-result-rate"),
        resultLhPerMin: document.getElementById("lht-result-lh-per-min"),
        resultGoldPerMin: document.getElementById("lht-result-gold-per-min"),
        resultNote: document.getElementById("lht-result-note"),
        newSession: document.getElementById("lht-new-session"),
        resultMenu: document.getElementById("lht-result-menu"),
        historyButton: document.getElementById("lht-history-button"),
        history: document.getElementById("lht-history"),
        historyClose: document.getElementById("lht-history-close"),
        historyBest: document.getElementById("lht-history-best"),
        historyList: document.getElementById("lht-history-list"),
        bottomHud: document.getElementById("lht-bottom-hud"),
        manaFill: document.getElementById("lht-mana-fill"),
        manaValue: document.getElementById("lht-mana-value"),
        notice: document.getElementById("lht-notice"),
        buffs: document.getElementById("lht-buffs"),
        abilitySlots: Array.prototype.slice.call(
            document.querySelectorAll(".lht-ability")
        )
    };

    const state = {
        hero: null,
        creeps: [],
        projectiles: [],
        floatingTexts: [],
        effects: [],
        stats: LastHit.createStats(),
        keys: new Set(),
        running: false,
        paused: false,
        waveTimer: 0,
        waveNumber: 0,
        selectedHeroId: null,
        elapsedSeconds: 0,
        animationTime: 0,
        sessionStarted: false,
        sessionFinalized: false,
        abilities: Abilities ? Abilities.createState() : null,
        targeting: null,
        pointerWorld: null
    };

    const view = {
        canvasWidth: 0,
        canvasHeight: 0,
        zoom: Config.camera.minZoom
    };

    const camera = Camera.create(Config.world, Config.viewport);

    function resize() {
        const rect = canvas.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const dpr = window.devicePixelRatio || 1;
        const deviceWidth = rect.width * dpr;
        const zoom = Math.max(
            Config.camera.minZoom,
            Math.min(
                Config.camera.maxZoom,
                Math.round(deviceWidth / Config.viewport.width)
            )
        );
        const width = Config.viewport.width * zoom;
        const height = Config.viewport.height * zoom;

        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }

        view.canvasWidth = width;
        view.canvasHeight = height;
        view.zoom = zoom;
        camera.zoom = zoom;

        Camera.clamp(camera);
    }

    function pointerToWorld(event) {
        const rect = canvas.getBoundingClientRect();

        if (!rect.width || !rect.height) {
            return { x: camera.x, y: camera.y };
        }

        const screenX = (event.clientX - rect.left) / rect.width *
            canvas.width;
        const screenY = (event.clientY - rect.top) / rect.height *
            canvas.height;

        return Camera.screenToWorld(camera, screenX, screenY);
    }

    function findCreepAt(point) {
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

    function cancelHeroAttack() {
        if (!state.hero) return;

        state.hero.windup = 0;
        state.hero.pendingTarget = null;
        state.hero.attackAnimActive = false;
        state.hero.attackAnimTime = 0;
    }

    function clampHero(hero) {
        const margin = Config.hero.clampMargin;

        hero.x = Math.max(
            margin,
            Math.min(Config.world.width - margin, hero.x)
        );
        hero.y = Math.max(
            margin,
            Math.min(Config.world.height - margin, hero.y)
        );
    }

    function setHeroDirection(hero, dx, dy) {
        if (dx === 0 && dy === 0) return;

        if (Math.abs(dx) > Math.abs(dy)) {
            hero.direction = dx < 0 ? "left" : "right";
        } else {
            hero.direction = dy < 0 ? "up" : "down";
        }
    }

    function moveHeroToward(hero, x, y, maxStep) {
        const dx = x - hero.x;
        const dy = y - hero.y;
        const distance = Math.hypot(dx, dy);

        if (distance === 0 || maxStep <= 0) return distance;

        const step = Math.min(maxStep, distance);

        hero.x += dx / distance * step;
        hero.y += dy / distance * step;

        return distance - step;
    }

    function performHeroAttack(target) {
        if (!isValidHeroTarget(target)) return;

        LastHit.recordHeroHit(state);

        const source = {
            kind: "hero",
            team: state.hero.team,
            heroId: state.hero.id
        };
        const bonus = Abilities
            ? Abilities.getAttackDamageBonus(state)
            : 0;
        const damage = state.hero.damage + bonus;

        if (state.hero.projectileSpeed > 0) {
            Combat.createProjectile(state, {
                x: state.hero.x,
                y: state.hero.y,
                target: target,
                source: source,
                damage: damage,
                speed: state.hero.projectileSpeed,
                radius: Config.hero.projectileRadius
            });
        } else {
            Combat.applyDamage(
                state,
                target,
                damage,
                source
            );
        }

        if (bonus > 0 && Abilities) {
            Abilities.showAttackBonus(state, target, bonus);
        }

        state.hero.attackFlash = 0.15;
    }

    function isValidHeroTarget(target) {
        return Combat.isValidCreepTarget(state, target);
    }

    function canHeroAttackTarget(target) {
        if (!isValidHeroTarget(target)) return false;
        if (target.team === Config.teams.enemy) return true;

        return (
            target.hp / target.maxHp <=
            Config.economy.denyThreshold
        );
    }

    function updateHero(dt) {
        const hero = state.hero;

        if (!hero) return;

        if (hero.attackAnimActive) {
            hero.attackAnimTime += dt;

            if (hero.attackAnimTime >= hero.attackPoint * 2.6) {
                hero.attackAnimActive = false;
            }
        }

        hero.moving = false;
        hero.attackTimer = Math.max(0, hero.attackTimer - dt);
        hero.attackFlash = Math.max(0, hero.attackFlash - dt);

        if (hero.windup > 0) {
            if (hero.pendingTarget) {
                hero.facing = hero.pendingTarget.x < hero.x ? -1 : 1;
                setHeroDirection(
                    hero,
                    hero.pendingTarget.x - hero.x,
                    hero.pendingTarget.y - hero.y
                );
            }

            if (!isValidHeroTarget(hero.pendingTarget)) {
                cancelHeroAttack();
            } else {
                hero.windup = Math.max(0, hero.windup - dt);

                if (hero.windup <= 0) {
                    const target = hero.pendingTarget;

                    hero.pendingTarget = null;

                    performHeroAttack(target);
                    hero.attackAnimTime = Math.max(
                        hero.attackAnimTime,
                        hero.attackPoint
                    );
                }
            }

            return;
        }

        let dx = 0;
        let dy = 0;

        if (state.keys.has("arrowup")) dy -= 1;
        if (state.keys.has("s") || state.keys.has("arrowdown")) dy += 1;
        if (state.keys.has("a") || state.keys.has("arrowleft")) dx -= 1;
        if (state.keys.has("d") || state.keys.has("arrowright")) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const length = Math.hypot(dx, dy);

            if (dx !== 0) {
                hero.facing = dx > 0 ? 1 : -1;
            }

            setHeroDirection(hero, dx, dy);

            hero.x += dx / length * hero.speed * dt;
            hero.y += dy / length * hero.speed * dt;
            hero.moving = dt > 0;
            clampHero(hero);
            return;
        }

        if (hero.attackTarget) {
            if (!isValidHeroTarget(hero.attackTarget)) {
                hero.attackTarget = null;
            } else {
                const distance = Math.hypot(
                    hero.attackTarget.x - hero.x,
                    hero.attackTarget.y - hero.y
                );

                hero.facing = hero.attackTarget.x < hero.x ? -1 : 1;
                setHeroDirection(
                    hero,
                    hero.attackTarget.x - hero.x,
                    hero.attackTarget.y - hero.y
                );

                if (distance > hero.attackRange + Config.hero.facingThreshold) {
                    moveHeroToward(
                        hero,
                        hero.attackTarget.x,
                        hero.attackTarget.y,
                        Math.min(
                            hero.speed * dt,
                            distance - hero.attackRange
                        )
                    );
                    hero.moving = dt > 0;
                } else if (
                    hero.attackTimer <= 0 &&
                    canHeroAttackTarget(hero.attackTarget)
                ) {
                    hero.windup = hero.attackPoint;
                    hero.pendingTarget = hero.attackTarget;
                    hero.attackTimer = hero.attackCooldown;
                    hero.attackAnimTime = 0;
                    hero.attackAnimActive = true;
                }

                clampHero(hero);
                return;
            }
        }

        if (hero.moveTarget) {
            if (Math.abs(hero.moveTarget.x - hero.x) >
                Config.hero.facingThreshold) {
                hero.facing = hero.moveTarget.x > hero.x ? 1 : -1;
            }

            setHeroDirection(
                hero,
                hero.moveTarget.x - hero.x,
                hero.moveTarget.y - hero.y
            );

            const distance = moveHeroToward(
                hero,
                hero.moveTarget.x,
                hero.moveTarget.y,
                hero.speed * dt
            );

            hero.moving = distance > Config.hero.acceptRange && dt > 0;

            if (distance <= Config.hero.acceptRange) {
                hero.moveTarget = null;
            }

            clampHero(hero);
        }
    }

    function updateFloatingTexts(dt) {
        for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
            const item = state.floatingTexts[i];

            item.age += dt;

            if (item.age >= item.duration) {
                state.floatingTexts.splice(i, 1);
            }
        }

        for (let i = state.effects.length - 1; i >= 0; i--) {
            const effect = state.effects[i];

            effect.age += dt;

            if (effect.age >= effect.duration) {
                state.effects.splice(i, 1);
            }
        }
    }

    function update(dt) {
        if (!state.running || state.paused || !state.hero) return;

        state.elapsedSeconds += dt;
        state.animationTime += dt;
        state.waveTimer += dt;

        if (state.waveTimer >= Config.waves.interval) {
            state.waveTimer -= Config.waves.interval;
            state.waveNumber += 1;

            Creeps.spawnWave(state, Config.teams.ally);
            Creeps.spawnWave(state, Config.teams.enemy);
        }

        updateHero(dt);
        Creeps.updateCreeps(state, dt);
        Abilities.update(state, dt);
        Combat.updateProjectiles(state, dt);
        updateFloatingTexts(dt);

        if (state.hero) {
            Camera.update(camera, state.hero, dt);
        }

        updateHUD();
    }

    function updateHUD() {
        const hero = state.hero;

        if (!hero) return;

        if (elements.hpFill) {
            elements.hpFill.style.width =
                `${Math.max(0, hero.hp) / hero.maxHp * 100}%`;
        }

        if (elements.hpValue) {
            elements.hpValue.textContent =
                `${Math.ceil(Math.max(0, hero.hp))} / ${hero.maxHp} HP`;
        }

        if (elements.manaFill) {
            elements.manaFill.style.width =
                `${Math.max(0, hero.mana || 0) / hero.maxMana * 100}%`;
        }

        if (elements.manaValue) {
            elements.manaValue.textContent =
                `${Math.floor(Math.max(0, hero.mana || 0))} / ` +
                `${hero.maxMana} MP`;
        }

        if (elements.lastHits) {
            elements.lastHits.textContent = state.stats.lastHits;
        }

        if (elements.denies) {
            elements.denies.textContent = state.stats.denies;
        }

        if (elements.missed) {
            elements.missed.textContent = state.stats.missedCreeps;
        }

        if (elements.gold) {
            elements.gold.textContent = state.stats.goldEarned;
        }

        if (elements.creeps) {
            elements.creeps.textContent = Creeps.liveCount(state);
        }

        if (elements.attackSpeed) {
            elements.attackSpeed.textContent =
                (1 / hero.attackCooldown).toFixed(2);
        }

        if (elements.wave) {
            elements.wave.textContent = state.waveNumber;
        }

        if (elements.waveTimer) {
            elements.waveTimer.textContent =
                `${Math.ceil(Math.max(
                    0,
                    Config.waves.interval - state.waveTimer
                ))}с`;
        }

        if (elements.heroDamage) {
            elements.heroDamage.textContent = hero.damage;
        }

        if (elements.heroRange) {
            elements.heroRange.textContent = hero.attackRange;
        }

        updateAbilityHUD(hero);
        updateBuffHUD();
        updateTargetHUD(hero);
    }

    function formatTooltip(ability) {
        const cooldown = ability.cooldown > 0
            ? `${ability.cooldown} с`
            : "без перезарядки";
        const parts = [
            '<span class="lht-tooltip-name">' + ability.name + '</span>',
            '<span class="lht-tooltip-type">' + ability.typeLabel + '</span>',
            '<span class="lht-tooltip-meta">Мана: ' +
                ability.manaCost + ' · Перезарядка: ' + cooldown +
                '</span>'
        ];

        if (ability.duration) {
            parts.push(
                '<span class="lht-tooltip-meta">Длительность: ' +
                ability.duration + ' с</span>'
            );
        }
        if (ability.type === "point" && ability.range) {
            parts.push(
                '<span class="lht-tooltip-meta">Дальность: ' +
                ability.range + '</span>'
            );
        }

        parts.push(
            '<span class="lht-tooltip-desc">' +
            ability.description + '</span>'
        );

        return parts.join("");
    }

    function configureAbilityHUD(hero) {
        if (!Abilities || !hero) return;

        for (const slot of elements.abilitySlots) {
            const ability = Abilities.getAbility(hero, slot.dataset.slot);

            if (!ability) continue;

            const icon = slot.querySelector(".lht-ability-icon");
            const key = slot.querySelector(".lht-ability-key");
            const name = slot.querySelector(".lht-ability-name");
            const cost = slot.querySelector(".lht-ability-cost");
            const passive = slot.querySelector(".lht-ability-passive");
            const tooltip = slot.querySelector(".lht-ability-tooltip");

            slot.dataset.abilityId = ability.id;
            slot.classList.toggle(
                "is-passive",
                ability.type === "passive"
            );

            if (icon) {
                icon.src = abilityIconBase + "/" + ability.icon;
                icon.alt = ability.name;
            }
            if (key) key.textContent = ability.key;
            if (name) name.textContent = ability.name;
            if (cost) {
                cost.textContent = ability.manaCost + " MP";
            }
            if (passive) {
                passive.textContent = ability.type === "passive"
                    ? "PASSIVE"
                    : "";
            }
            if (tooltip) {
                tooltip.innerHTML = formatTooltip(ability);
            }

            slot.setAttribute(
                "aria-label",
                ability.key + " — " + ability.name
            );
        }
    }

    function updateAbilityHUD(hero) {
        if (!Abilities || !hero) return;

        for (const slot of elements.abilitySlots) {
            const ability = Abilities.getAbility(hero, slot.dataset.slot);

            if (!ability) continue;

            const cooldown = Abilities.getCooldown(state, ability.id);
            const remaining = Abilities.getRemaining(state, ability.id);
            const cooling = cooldown > 0;
            const noMana = (hero.mana || 0) < ability.manaCost;
            const targeting = !!(
                state.targeting &&
                state.targeting.abilityId === ability.id
            );
            const cd = slot.querySelector(".lht-ability-cd");
            const duration = slot.querySelector(".lht-ability-duration");
            const cost = slot.querySelector(".lht-ability-cost");

            slot.classList.toggle("is-cooling", cooling);
            slot.classList.toggle(
                "is-nomana",
                noMana && !cooling && ability.type !== "passive"
            );
            slot.classList.toggle("is-active", remaining > 0);
            slot.classList.toggle("is-targeting", targeting);

            if (cd) {
                cd.textContent = cooling
                    ? String(Math.ceil(cooldown))
                    : "";
            }
            if (duration) {
                duration.textContent = remaining > 0
                    ? remaining.toFixed(1) + "s"
                    : "";
            }
            if (cost) {
                cost.textContent = ability.manaCost + " MP";
                cost.classList.toggle(
                    "is-short",
                    noMana && ability.manaCost > 0
                );
            }
        }
    }

    let buffSignature = null;

    function updateBuffHUD() {
        if (!elements.buffs || !Abilities) return;

        const effects = Abilities.getActiveEffects(state);
        const signature = effects.map(function (effect) {
            return effect.id + ":" + Math.ceil(effect.remaining * 10);
        }).join("|");

        if (signature === buffSignature) return;

        buffSignature = signature;
        elements.buffs.innerHTML = "";

        for (const effect of effects) {
            const chip = document.createElement("span");

            chip.className = "lht-buff";
            chip.style.borderColor = effect.color;
            chip.style.color = effect.color;
            chip.textContent =
                effect.name + " " + effect.remaining.toFixed(1) + "с";
            elements.buffs.appendChild(chip);
        }
    }

    let noticeTimer = 0;

    function showNotice(text, tone) {
        if (!elements.notice) return;

        elements.notice.textContent = text;
        elements.notice.className = "lht-notice is-visible" +
            (tone === "error" ? " is-error" : "");

        window.clearTimeout(noticeTimer);
        noticeTimer = window.setTimeout(function () {
            elements.notice.className = "lht-notice";
        }, 1800);
    }

    function clearTargeting() {
        state.targeting = null;
        state.pointerWorld = null;
    }

    function activateAbilitySlot(slotId) {
        if (
            !state.running ||
            state.paused ||
            !state.hero ||
            !Abilities
        ) {
            return;
        }

        const ability = Abilities.getAbility(state.hero, slotId);

        if (!ability) return;

        if (ability.type === "passive") {
            showNotice(ability.name + " — пассивная способность");
            return;
        }

        const check = Abilities.canCast(state, ability.id, null);

        if (!check.ok) {
            showNotice(
                check.message,
                check.code === "mana" ? "error" : "warn"
            );
            return;
        }

        if (ability.type === "point" || ability.type === "creep") {
            state.targeting = {
                abilityId: ability.id,
                mode: ability.type
            };
            showNotice(
                ability.type === "point"
                    ? "Выберите точку для " + ability.name
                    : "Выберите цель для " + ability.name
            );
            canvas.focus({ preventScroll: true });
            return;
        }

        const result = Abilities.cast(state, ability.id, null);

        if (!result.ok) {
            showNotice(
                result.message,
                result.code === "mana" ? "error" : "warn"
            );
            return;
        }

        canvas.focus({ preventScroll: true });
    }

    function setupAbilitySlots() {
        for (const slot of elements.abilitySlots) {
            slot.addEventListener("click", function () {
                activateAbilitySlot(slot.dataset.slot);
                canvas.focus({ preventScroll: true });
            });
        }
    }

    function heroEffectiveDamage() {
        if (!state.hero) return 0;

        return state.hero.damage + (
            Abilities ? Abilities.getAttackDamageBonus(state) : 0
        );
    }

    function updateTargetHUD(hero) {
        const target = hero.attackTarget;

        if (!isValidHeroTarget(target)) {
            if (elements.targetName) elements.targetName.textContent = "—";
            if (elements.targetHp) elements.targetHp.textContent = "—";
            if (elements.targetState) {
                elements.targetState.textContent = "—";
                elements.targetState.className = "lht-target-state";
            }
            return;
        }

        if (elements.targetName) {
            elements.targetName.textContent =
                `${target.team === Config.teams.enemy ? "Красный" : "Синий"} ${target.creepType}`;
        }

        if (elements.targetHp) {
            elements.targetHp.textContent =
                `${Math.ceil(target.hp)} / ${target.maxHp}`;
        }

        if (!elements.targetState) return;

        elements.targetState.className = "lht-target-state";

        if (target.team === Config.teams.enemy) {
            if (target.hp <= heroEffectiveDamage()) {
                elements.targetState.textContent = "В ЗОНЕ LAST HIT";
                elements.targetState.classList.add("last-hit");
            } else {
                elements.targetState.textContent = "ЦЕЛЬ";
            }
            return;
        }

        if (
            target.hp / target.maxHp <=
            Config.economy.denyThreshold
        ) {
            elements.targetState.textContent = "DENY ДОСТУПЕН";
            elements.targetState.classList.add("deny-ready");
        } else {
            elements.targetState.textContent = "DENY НЕДОСТУПЕН";
            elements.targetState.classList.add("deny-locked");
        }
    }

    function formatDuration(seconds) {
        const total = Math.max(0, Math.floor(seconds));
        const minutes = Math.floor(total / 60);
        const rest = total % 60;

        return `${minutes}:${String(rest).padStart(2, "0")}`;
    }

    function formatDate(value) {
        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) return "—";

        return date.toLocaleString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            year: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function buildSessionSummary() {
        const stats = state.stats;
        const elapsed = Math.max(0, state.elapsedSeconds);
        const enemyKills = stats.lastHits;
        const consideredDeaths =
            stats.lastHits + stats.missedCreeps;
        const lastHitRate = consideredDeaths > 0
            ? stats.lastHits / consideredDeaths * 100
            : 0;
        const lastHitsPerMinute = elapsed > 0
            ? stats.lastHits / (elapsed / 60)
            : 0;
        const goldPerMinute = elapsed > 0
            ? stats.goldEarned / (elapsed / 60)
            : 0;

        return {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            date: new Date().toISOString(),
            heroId: state.hero.id,
            heroName: state.hero.name,
            durationSeconds: elapsed,
            lastHits: stats.lastHits,
            denies: stats.denies,
            missedCreeps: stats.missedCreeps,
            gold: stats.goldEarned,
            totalAttacks: stats.totalAttacks,
            enemyKills: enemyKills,
            lastHitRate: lastHitRate,
            lastHitsPerMinute: lastHitsPerMinute,
            goldPerMinute: goldPerMinute
        };
    }

    function setHudVisible(visible) {
        if (elements.hud) {
            elements.hud.classList.toggle("is-hidden", !visible);
        }

        if (elements.info) {
            elements.info.classList.toggle("is-hidden", !visible);
        }

        if (elements.bottomHud) {
            elements.bottomHud.classList.toggle("is-hidden", !visible);
        }
    }

    function showPause() {
        if (elements.pause) {
            elements.pause.classList.remove("is-hidden");
        }
    }

    function hidePause() {
        if (elements.pause) {
            elements.pause.classList.add("is-hidden");
        }
    }

    function pauseGame() {
        if (
            !state.running ||
            state.paused ||
            state.sessionFinalized
        ) {
            return;
        }

        state.paused = true;
        state.keys.clear();
        state.targeting = null;
        state.pointerWorld = null;
        showPause();
    }

    function resumeGame() {
        if (!state.paused) return;

        state.paused = false;
        hidePause();
        canvas.focus({ preventScroll: true });
    }

    function showResult(summary, saved) {
        setHudVisible(false);
        hidePause();

        if (elements.resultHero) {
            elements.resultHero.textContent = summary.heroName;
        }

        if (elements.resultDuration) {
            elements.resultDuration.textContent =
                formatDuration(summary.durationSeconds);
        }

        if (elements.resultLastHits) {
            elements.resultLastHits.textContent = summary.lastHits;
        }

        if (elements.resultDenies) {
            elements.resultDenies.textContent = summary.denies;
        }

        if (elements.resultMissed) {
            elements.resultMissed.textContent = summary.missedCreeps;
        }

        if (elements.resultGold) {
            elements.resultGold.textContent = summary.gold;
        }

        if (elements.resultAttacks) {
            elements.resultAttacks.textContent = summary.totalAttacks;
        }

        if (elements.resultKills) {
            elements.resultKills.textContent = summary.enemyKills;
        }

        if (elements.resultRate) {
            elements.resultRate.textContent =
                `${summary.lastHitRate.toFixed(1)}%`;
        }

        if (elements.resultLhPerMin) {
            elements.resultLhPerMin.textContent =
                summary.lastHitsPerMinute.toFixed(1);
        }

        if (elements.resultGoldPerMin) {
            elements.resultGoldPerMin.textContent =
                summary.goldPerMinute.toFixed(1);
        }

        if (elements.resultNote) {
            elements.resultNote.textContent = saved
                ? "Результат сохранён локально."
                : "Не удалось сохранить результат локально.";
        }

        if (elements.result) {
            elements.result.classList.remove("is-hidden");
        }
    }

    function finalizeSession(showResults) {
        if (!state.sessionStarted || state.sessionFinalized) {
            return null;
        }

        state.sessionFinalized = true;
        state.running = false;
        state.paused = false;
        state.keys.clear();
        hidePause();

        const summary = buildSessionSummary();
        const result = ResultsStore
            ? ResultsStore.addSession(summary)
            : { saved: false };

        if (showResults) {
            showResult(summary, !!result.saved);
        }

        return summary;
    }

    function showMenu() {
        state.running = false;
        state.paused = false;
        state.sessionStarted = false;
        state.hero = null;
        state.creeps = [];
        state.projectiles = [];
        state.floatingTexts = [];
        state.effects = [];
        state.keys.clear();
        state.targeting = null;
        state.pointerWorld = null;
        state.abilities = Abilities ? Abilities.createState() : null;
        buffSignature = null;

        setHudVisible(false);
        hidePause();

        if (elements.result) {
            elements.result.classList.add("is-hidden");
        }

        if (elements.history) {
            elements.history.classList.add("is-hidden");
        }

        if (elements.menu) {
            elements.menu.classList.remove("is-hidden");
        }
    }

    function returnToMenu() {
        if (state.sessionStarted && !state.sessionFinalized) {
            finalizeSession(false);
        }

        showMenu();
    }

    function closeHistory() {
        if (elements.history) {
            elements.history.classList.add("is-hidden");
        }
    }

    function renderHistory() {
        if (!elements.historyBest || !elements.historyList) return;

        elements.historyBest.innerHTML = "";
        elements.historyList.innerHTML = "";

        const data = ResultsStore
            ? ResultsStore.load()
            : { sessions: [], best: {} };

        for (const heroId of ["anti_mage", "terrorblade"]) {
            const config = Heroes.get(heroId);
            const best = data.best[heroId] || {};
            const card = document.createElement("div");

            card.className = "lht-best-card";

            const title = document.createElement("strong");
            title.textContent = config ? config.name : heroId;
            card.appendChild(title);

            const text = document.createElement("div");
            text.textContent =
                `Лучший Last Hits/мин: ${cleanHistoryNumber(
                    best.lastHitsPerMinute
                ).toFixed(1)} · Лучший Gold/мин: ${cleanHistoryNumber(
                    best.goldPerMinute
                ).toFixed(1)}`;
            card.appendChild(text);
            elements.historyBest.appendChild(card);
        }

        if (data.sessions.length === 0) {
            const empty = document.createElement("div");
            empty.className = "lht-history-empty";
            empty.textContent = "Пока нет завершённых тренировок.";
            elements.historyList.appendChild(empty);
            return;
        }

        const labels = [
            "Дата", "Герой", "Время", "LH", "D", "M",
            "Gold", "LH/м", "Gold/м"
        ];
        const header = document.createElement("div");
        header.className = "lht-history-row lht-history-head";

        for (const label of labels) {
            const cell = document.createElement("span");
            cell.textContent = label;
            header.appendChild(cell);
        }

        elements.historyList.appendChild(header);

        for (const session of data.sessions) {
            const row = document.createElement("div");
            row.className = "lht-history-row";

            const values = [
                formatDate(session.date),
                session.heroName,
                formatDuration(session.durationSeconds),
                String(session.lastHits),
                String(session.denies),
                String(session.missedCreeps),
                String(session.gold),
                session.lastHitsPerMinute.toFixed(1),
                session.goldPerMinute.toFixed(1)
            ];

            for (let i = 0; i < values.length; i++) {
                const cell = document.createElement("span");
                cell.textContent = values[i];
                cell.dataset.label = labels[i];
                row.appendChild(cell);
            }

            elements.historyList.appendChild(row);
        }
    }

    function cleanHistoryNumber(value) {
        return (
            typeof value === "number" &&
            Number.isFinite(value) &&
            value >= 0
        ) ? value : 0;
    }

    function openHistory() {
        renderHistory();

        if (elements.history) {
            elements.history.classList.remove("is-hidden");
        }
    }

    function buildMenu() {
        if (!elements.heroCards) return;

        elements.heroCards.innerHTML = "";

        for (const hero of Heroes.all()) {
            const card = document.createElement("button");
            const portrait = document.createElement("div");
            const info = document.createElement("div");
            const name = document.createElement("strong");
            const description = document.createElement("p");
            const stats = document.createElement("div");

            card.type = "button";
            card.className = "hero-card";
            card.dataset.heroId = hero.id;

            portrait.className = "hero-portrait";
            portrait.innerHTML = Art.heroPortrait(hero.id);
            portrait.style.background =
                `linear-gradient(145deg, ${hero.color}, ${hero.darkColor})`;

            info.className = "hero-card-info";
            name.textContent = hero.name;
            description.textContent = hero.description;

            stats.className = "hero-card-stats";
            stats.innerHTML =
                `<span>Урон <b>${hero.damage}</b></span>` +
                `<span>Атака <b>${(1 / hero.attackCooldown).toFixed(2)}/сек</b></span>` +
                `<span>Дальность <b>${hero.attackRange}</b></span>`;

            info.appendChild(name);
            info.appendChild(description);
            info.appendChild(stats);
            card.appendChild(portrait);
            card.appendChild(info);

            card.addEventListener("click", function () {
                startGame(hero.id);
            });

            elements.heroCards.appendChild(card);
        }
    }

    function startGame(heroId) {
        const config = Heroes.get(heroId);

        if (!config) return;

        state.selectedHeroId = heroId;
        state.hero = {
            kind: "hero",
            id: config.id,
            team: Config.teams.ally,
            x: Config.world.heroStart.x,
            y: Config.world.heroStart.y,
            radius: Config.hero.radius,
            hp: config.maxHp,
            maxHp: config.maxHp,
            mana: config.maxMana,
            maxMana: config.maxMana,
            manaRegen: config.manaRegen,
            speed: config.speed,
            damage: config.damage,
            baseDamage: config.damage,
            attackRange: config.attackRange,
            baseAttackRange: config.attackRange,
            metamorphosisActive: false,
            attackCooldown: config.attackCooldown,
            attackPoint: config.attackPoint,
            projectileSpeed: config.projectileSpeed,
            color: config.color,
            darkColor: config.darkColor,
            lightColor: config.lightColor,
            name: config.name,
            direction: "down",
            attackTimer: 0,
            attackFlash: 0,
            attackAnimTime: 0,
            attackAnimActive: false,
            attackTarget: null,
            moveTarget: null,
            windup: 0,
            pendingTarget: null,
            moving: false,
            facing: 1
        };
        state.creeps = [];
        state.projectiles = [];
        state.floatingTexts = [];
        state.effects = [];
        state.stats = LastHit.createStats();
        state.abilities = Abilities ? Abilities.createState() : null;
        state.targeting = null;
        state.pointerWorld = null;
        buffSignature = null;
        state.keys.clear();
        state.waveTimer = 0;
        state.waveNumber = 1;
        state.elapsedSeconds = 0;
        state.animationTime = 0;
        state.running = true;
        state.paused = false;
        state.sessionStarted = true;
        state.sessionFinalized = false;

        Creeps.spawnWave(state, Config.teams.ally);
        Creeps.spawnWave(state, Config.teams.enemy);

        Camera.snap(camera, state.hero);

        if (elements.menu) {
            elements.menu.classList.add("is-hidden");
        }

        if (elements.pause) {
            elements.pause.classList.add("is-hidden");
        }

        if (elements.result) {
            elements.result.classList.add("is-hidden");
        }

        if (elements.history) {
            elements.history.classList.add("is-hidden");
        }

        setHudVisible(true);

        if (elements.heroName) {
            elements.heroName.textContent = config.name;
        }

        if (elements.heroAvatar) {
            elements.heroAvatar.innerHTML = Art.heroPortrait(config.id);
            elements.heroAvatar.style.background =
                `linear-gradient(145deg, ${config.color}, ${config.darkColor})`;
        }

        configureAbilityHUD(state.hero);
        updateHUD();
        canvas.focus({ preventScroll: true });
    }

    canvas.addEventListener("pointerdown", function (event) {
        if (!state.running || state.paused || !state.hero || event.button !== 0) return;

        canvas.focus({ preventScroll: true });

        const point = pointerToWorld(event);

        state.pointerWorld = point;

        if (state.targeting) {
            const abilityId = state.targeting.abilityId;
            const mode = state.targeting.mode;
            const target = mode === "creep"
                ? findCreepAt(point)
                : point;

            if (!target) {
                showNotice("Нужна цель", "warn");
                clearTargeting();
                return;
            }

            const result = Abilities.cast(state, abilityId, target);

            if (!result.ok) {
                showNotice(
                    result.message,
                    result.code === "mana" ? "error" : "warn"
                );
            }

            clearTargeting();
            return;
        }

        const target = findCreepAt(point);

        cancelHeroAttack();

        if (target) {
            state.hero.attackTarget = target;
            state.hero.moveTarget = null;
        } else {
            state.hero.attackTarget = null;
            state.hero.moveTarget = point;
        }
    });

    canvas.addEventListener("pointermove", function (event) {
        if (!state.running || state.paused || !state.hero) return;

        state.pointerWorld = pointerToWorld(event);
    });

    canvas.addEventListener("pointerleave", function () {
        state.pointerWorld = null;
    });

    canvas.addEventListener("keydown", function (event) {
        const key = event.key.toLowerCase();
        const movementKeys = [
            "a", "s", "d",
            "arrowup", "arrowdown", "arrowleft", "arrowright"
        ];

        if (movementKeys.indexOf(key) === -1) return;

        event.preventDefault();

        if (!state.running || state.paused || !state.hero) return;

        state.keys.add(key);
        state.hero.attackTarget = null;
        state.hero.moveTarget = null;
        cancelHeroAttack();
    });

    canvas.addEventListener("keyup", function (event) {
        state.keys.delete(event.key.toLowerCase());
    });

    canvas.addEventListener("blur", function () {
        state.keys.clear();
    });

    if (elements.pauseButton) {
        elements.pauseButton.addEventListener("click", pauseGame);
    }

    if (elements.finishButton) {
        elements.finishButton.addEventListener("click", function () {
            finalizeSession(true);
        });
    }

    if (elements.resume) {
        elements.resume.addEventListener("click", resumeGame);
    }

    if (elements.restart) {
        elements.restart.addEventListener("click", function () {
            if (state.selectedHeroId) {
                startGame(state.selectedHeroId);
            }
        });
    }

    if (elements.pauseFinish) {
        elements.pauseFinish.addEventListener("click", function () {
            finalizeSession(true);
        });
    }

    if (elements.pauseMenu) {
        elements.pauseMenu.addEventListener("click", returnToMenu);
    }

    if (elements.newSession) {
        elements.newSession.addEventListener("click", function () {
            if (state.selectedHeroId) {
                startGame(state.selectedHeroId);
            }
        });
    }

    if (elements.resultMenu) {
        elements.resultMenu.addEventListener("click", showMenu);
    }

    if (elements.historyButton) {
        elements.historyButton.addEventListener("click", openHistory);
    }

    if (elements.historyClose) {
        elements.historyClose.addEventListener("click", closeHistory);
    }

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
            state.keys.clear();
        }
    });

    document.addEventListener("keydown", function (event) {
        const tag = event.target && event.target.tagName;
        const typing = tag === "INPUT" ||
            tag === "TEXTAREA" ||
            (event.target && event.target.isContentEditable);
        const key = event.key.toLowerCase();

        if (
            !typing &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey &&
            ["q", "w", "e", "r"].indexOf(key) !== -1 &&
            state.running &&
            !state.paused &&
            !state.sessionFinalized
        ) {
            event.preventDefault();
            activateAbilitySlot(key);
            return;
        }

        if (event.key !== "Escape") return;

        if (state.targeting) {
            clearTargeting();
            return;
        }

        if (
            elements.history &&
            !elements.history.classList.contains("is-hidden")
        ) {
            closeHistory();
            return;
        }

        if (state.paused) {
            resumeGame();
            return;
        }

        if (
            state.running &&
            state.sessionStarted &&
            !state.sessionFinalized
        ) {
            pauseGame();
        }
    });

    function frame(time) {
        const rawDelta = lastTime
            ? (time - lastTime) / 1000
            : 0;
        const dt = document.hidden
            ? 0
            : Math.min(rawDelta, 0.05);

        lastTime = time;

        update(dt);
        Renderer.draw(ctx, state, view, state.animationTime, camera);

        requestAnimationFrame(frame);
    }

    let lastTime = 0;
    let observer = null;

    if ("ResizeObserver" in window) {
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
    } else {
        window.addEventListener("resize", resize);
    }

    window.addEventListener("beforeunload", function () {
        if (observer) {
            observer.disconnect();
        }
    });

    resize();
    buildMenu();
    setupAbilitySlots();

    Tilemap.load(mapUrl).catch(function (error) {
        if (global.console && console.error) {
            console.error("Не удалось загрузить карту:", error);
        }
    });

    Sprites.load({
        anti_mage: {
            idle: antiMageIdleUrl,
            walk: antiMageWalkUrl,
            attack: antiMageAttackUrl
        },
        terrorblade: {
            idle: terrorbladeIdleUrl,
            walk: terrorbladeWalkUrl,
            attack: terrorbladeAttackUrl,
            metamorphosis: terrorbladeMetamorphosisUrl
        }
    }).catch(function (error) {
        if (global.console && console.error) {
            console.error(
                "Не удалось загрузить спрайты героев:",
                error.message
            );
        }
    });

    Sprites.loadCreeps(creepSources).catch(function (error) {
        if (global.console && console.error) {
            console.error(
                "Не удалось загрузить спрайты крипов:",
                error.message
            );
        }
    });

    requestAnimationFrame(frame);

    global.LHT.Game = {
        state: state,
        camera: camera,
        startGame: startGame,
        update: update,
        resize: resize,
        pause: pauseGame,
        resume: resumeGame,
        finish: function () {
            return finalizeSession(true);
        },
        returnToMenu: returnToMenu,
        summary: buildSessionSummary
    };
})(window);
