(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const FRAME_SIZE = 128;
    const IDLE_WIDTH = 512;
    const IDLE_HEIGHT = 128;
    const ANIM_WIDTH = 512;
    const ANIM_HEIGHT = 512;
    const FOOT_Y = 116;
    const CENTER_X = 64;
    const WALK_FPS = 9;

    const CREEP_FRAME = 64;
    const CREEP_ANCHOR_X = 32;
    const CREEP_ANCHOR_Y = 58;
    const CREEP_WALK_FPS = 8;

    const DIRECTIONS = {
        down: 0,
        left: 1,
        right: 2,
        up: 3
    };

    const sheetsByHero = {};
    const creepSheetsByCombo = {};

    let loadError = null;
    let creepLoadError = null;

    function validateImage(name, image, width, height) {
        if (
            image.naturalWidth !== width ||
            image.naturalHeight !== height
        ) {
            throw new Error(
                name + ": ожидался " + width + "×" + height +
                ", получено " + image.naturalWidth + "×" +
                image.naturalHeight
            );
        }

        return image;
    }

    function loadHero(heroId, sources) {
        if (!sources || !sources.idle || !sources.walk || !sources.attack) {
            return Promise.reject(
                new Error(
                    heroId + ": не заданы все листы idle, walk, attack."
                )
            );
        }

        const images = {
            idle: sources.idle,
            walk: sources.walk,
            attack: sources.attack
        };

        if (sources.metamorphosis) {
            images.metamorphosis = sources.metamorphosis;
        }

        return global.LHT.Assets.loadImages(images)
            .then(function (loaded) {
                validateImage(
                    heroId + " idle",
                    loaded.idle,
                    IDLE_WIDTH,
                    IDLE_HEIGHT
                );
                validateImage(
                    heroId + " walk",
                    loaded.walk,
                    ANIM_WIDTH,
                    ANIM_HEIGHT
                );
                validateImage(
                    heroId + " attack",
                    loaded.attack,
                    ANIM_WIDTH,
                    ANIM_HEIGHT
                );
                if (loaded.metamorphosis) {
                    validateImage(
                        heroId + " metamorphosis",
                        loaded.metamorphosis,
                        IDLE_WIDTH,
                        IDLE_HEIGHT
                    );
                }

                sheetsByHero[heroId] = loaded;

                return loaded;
            }).catch(function (error) {
            throw new Error(heroId + ": " + error.message);
        });
    }

    function load(sourcesByHero) {
        const heroIds = Object.keys(sourcesByHero || {});

        if (heroIds.length === 0) {
            return Promise.reject(
                new Error("Не заданы листы спрайтов героев.")
            );
        }

        return Promise.all(heroIds.map(function (heroId) {
            return loadHero(heroId, sourcesByHero[heroId]);
        })).then(function () {
            loadError = null;

            return sheetsByHero;
        }).catch(function (error) {
            loadError = error;
            throw error;
        });
    }

    function loadCreepCombo(comboId, sources) {
        if (!sources || !sources.idle || !sources.walk || !sources.attack) {
            return Promise.reject(
                new Error(
                    comboId + ": не заданы все листы idle, walk, attack."
                )
            );
        }

        return global.LHT.Assets.loadImages({
            idle: sources.idle,
            walk: sources.walk,
            attack: sources.attack
        }).then(function (loaded) {
            validateImage(
                comboId + " idle",
                loaded.idle,
                128,
                64
            );
            validateImage(
                comboId + " walk",
                loaded.walk,
                256,
                128
            );
            validateImage(
                comboId + " attack",
                loaded.attack,
                192,
                128
            );

            creepSheetsByCombo[comboId] = loaded;

            return loaded;
        }).catch(function (error) {
            throw new Error(comboId + ": " + error.message);
        });
    }

    function loadCreeps(sourcesByCombo) {
        const comboIds = Object.keys(sourcesByCombo || {});

        if (comboIds.length === 0) {
            return Promise.reject(
                new Error("Не заданы листы спрайтов крипов.")
            );
        }

        return Promise.all(comboIds.map(function (comboId) {
            return loadCreepCombo(comboId, sourcesByCombo[comboId]);
        })).then(function () {
            creepLoadError = null;

            return creepSheetsByCombo;
        }).catch(function (error) {
            creepLoadError = error;
            throw error;
        });
    }

    function isReadyFor(heroId) {
        const sheets = sheetsByHero[heroId];

        return !!(sheets && sheets.idle && sheets.walk && sheets.attack);
    }

    function isMetamorphosisReadyFor(heroId) {
        const sheets = sheetsByHero[heroId];

        return !!(sheets && sheets.metamorphosis);
    }

    function isReady() {
        const heroIds = Object.keys(sheetsByHero);

        return heroIds.length > 0 && heroIds.every(isReadyFor);
    }

    function getError() {
        return loadError;
    }

    function directionToIndex(direction) {
        return DIRECTIONS[direction] !== undefined
            ? DIRECTIONS[direction]
            : DIRECTIONS.down;
    }

    function getFrameInfo(hero, time) {
        if (!hero) return null;

        const direction = hero.direction || "down";

        if (
            hero.metamorphosisActive &&
            isMetamorphosisReadyFor(hero.id)
        ) {
            return {
                state: "metamorphosis",
                sheet: "metamorphosis",
                frame: 0,
                direction: direction,
                sourceX: directionToIndex(direction) * FRAME_SIZE,
                sourceY: 0
            };
        }

        if (hero.attackAnimActive) {
            const point = hero.attackPoint > 0
                ? hero.attackPoint
                : 0.25;
            const elapsed = Math.max(0, hero.attackAnimTime || 0);
            let frame;

            if (elapsed < point * 0.32) {
                frame = 0;
            } else if (elapsed < point) {
                frame = 1;
            } else if (elapsed < point * 1.8) {
                frame = 2;
            } else {
                frame = 3;
            }

            return {
                state: "attack",
                sheet: "attack",
                frame: frame,
                direction: direction,
                sourceX: frame * FRAME_SIZE,
                sourceY: directionToIndex(direction) * FRAME_SIZE
            };
        }

        if (hero.moving) {
            const frame = Math.floor((time || 0) * WALK_FPS) % 4;

            return {
                state: "walk",
                sheet: "walk",
                frame: frame,
                direction: direction,
                sourceX: frame * FRAME_SIZE,
                sourceY: directionToIndex(direction) * FRAME_SIZE
            };
        }

        return {
            state: "idle",
            sheet: "idle",
            frame: 0,
            direction: direction,
            sourceX: directionToIndex(direction) * FRAME_SIZE,
            sourceY: 0
        };
    }

    function drawTargetLine(ctx, hero) {
        if (!hero.attackTarget) return;

        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.setLineDash([5, 7]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hero.x, hero.y);
        ctx.lineTo(hero.attackTarget.x, hero.attackTarget.y);
        ctx.stroke();
        ctx.restore();
    }

    function drawHero(ctx, hero, time) {
        if (!hero || !isReadyFor(hero.id)) return false;

        const info = getFrameInfo(hero, time);
        const sheet = sheetsByHero[hero.id][info.sheet];

        if (!sheet) return false;

        const drawX = Math.round(hero.x) - CENTER_X;
        const drawY = Math.round(hero.y) - FOOT_Y;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            sheet,
            info.sourceX,
            info.sourceY,
            FRAME_SIZE,
            FRAME_SIZE,
            drawX,
            drawY,
            FRAME_SIZE,
            FRAME_SIZE
        );
        ctx.restore();

        drawTargetLine(ctx, hero);

        return true;
    }

    function creepKey(creepOrKey) {
        if (!creepOrKey) return null;

        if (typeof creepOrKey === "string") {
            return creepOrKey;
        }

        return creepOrKey.team + "_" + creepOrKey.creepType;
    }

    function isCreepReadyFor(creepOrKey) {
        const key = creepKey(creepOrKey);
        const sheets = key ? creepSheetsByCombo[key] : null;

        return !!(sheets && sheets.idle && sheets.walk && sheets.attack);
    }

    function getCreepFrameInfo(creep, time) {
        if (!creep) return null;

        const facing = creep.facing === "left" ? "left" : "right";
        const row = facing === "left" ? 0 : 1;

        if (creep.attackAnimActive) {
            const point = creep.attackPoint > 0
                ? creep.attackPoint
                : 0.2;
            const elapsed = Math.max(0, creep.attackAnimTime || 0);
            let frame;

            if (elapsed < point * 0.55) {
                frame = 0;
            } else if (elapsed < point) {
                frame = 1;
            } else {
                frame = 2;
            }

            return {
                state: "attack",
                sheet: "attack",
                frame: frame,
                direction: facing,
                sourceX: frame * CREEP_FRAME,
                sourceY: row * CREEP_FRAME
            };
        }

        if (creep.moving) {
            const frame = Math.floor((time || 0) * CREEP_WALK_FPS) % 4;

            return {
                state: "walk",
                sheet: "walk",
                frame: frame,
                direction: facing,
                sourceX: frame * CREEP_FRAME,
                sourceY: row * CREEP_FRAME
            };
        }

        return {
            state: "idle",
            sheet: "idle",
            frame: 0,
            direction: facing,
            sourceX: facing === "left" ? 0 : CREEP_FRAME,
            sourceY: 0
        };
    }

    function drawCreep(ctx, creep, time) {
        if (!creep || !isCreepReadyFor(creep)) return false;

        const info = getCreepFrameInfo(creep, time);
        const sheet = creepSheetsByCombo[creepKey(creep)][info.sheet];

        if (!sheet) return false;

        const drawX = Math.round(creep.x) - CREEP_ANCHOR_X;
        const drawY = Math.round(creep.y) - CREEP_ANCHOR_Y;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            sheet,
            info.sourceX,
            info.sourceY,
            CREEP_FRAME,
            CREEP_FRAME,
            drawX,
            drawY,
            CREEP_FRAME,
            CREEP_FRAME
        );
        ctx.restore();

        return true;
    }

    global.LHT.Sprites = {
        load: load,
        loadCreeps: loadCreeps,
        isReady: isReady,
        isReadyFor: isReadyFor,
        isMetamorphosisReadyFor: isMetamorphosisReadyFor,
        isCreepReadyFor: isCreepReadyFor,
        canDrawCreep: isCreepReadyFor,
        getError: getError,
        getCreepError: function () {
            return creepLoadError;
        },
        directionToIndex: directionToIndex,
        getFrameInfo: getFrameInfo,
        getCreepFrameInfo: getCreepFrameInfo,
        drawHero: drawHero,
        drawCreep: drawCreep
    };
})(window);
