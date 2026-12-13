(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const HEROES = {
        anti_mage: {
            id: "anti_mage",
            name: "Anti-Mage",
            color: "#8f7bff",
            darkColor: "#34246d",
            lightColor: "#e3d9ff",
            damage: 60,
            attackRange: 200,
            attackCooldown: 0.9,
            attackPoint: 0.25,
            projectileSpeed: 0,
            speed: 560,
            maxHp: 560,
            maxMana: 300,
            manaRegen: 10,
            description: "Быстрый ближний бой. Короткая задержка атаки и высокий урон."
        },
        terrorblade: {
            id: "terrorblade",
            name: "Terrorblade",
            color: "#b06cff",
            darkColor: "#452068",
            lightColor: "#ecd4ff",
            damage: 45,
            attackRange: 420,
            attackCooldown: 1.05,
            attackPoint: 0.35,
            projectileSpeed: 1640,
            speed: 500,
            maxHp: 500,
            maxMana: 300,
            manaRegen: 10,
            description: "Дальний бой. Атакует снарядом и держится позади линии."
        }
    };

    global.LHT.Heroes = {
        all: function () {
            return Object.values(HEROES).map(function (hero) {
                return Object.assign({}, hero);
            });
        },
        get: function (id) {
            return HEROES[id] ? Object.assign({}, HEROES[id]) : null;
        }
    };
})(window);
