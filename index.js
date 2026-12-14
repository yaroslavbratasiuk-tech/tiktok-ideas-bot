require('dotenv').config();
const { Telegraf } = require('telegraf');

// Идеи для TikTok видео по категориям
const ideas = {
  sport: [
    'Показание 5 лучших упражнений для пресса за 1 минуту',
    'Как сжечь калории за домашней тренировкой без инвентаря',
    '10-минутная разминка перед работой',
    'Трансформация за месяц: реальные результаты',
    'Как правильно делать приседания с ошибками',
    'Оборудование из дома: тренировка с бутылками воды',
    'Почему не растут мышцы: 5 ошибок',
    'Быстрый тренинг для ног за 7 минут',
    'Сравнение кроссфита и кроссфит-атлетов',
    'Как начать бегать с нуля без травм'
  ],
  animals: [
    'Разновидности кошек, о которых вы не знали',
    'Как учить попугаю говорить фразы',
    'Смешные моменты из собачьей жизни',
    'Маленькие хомячки, которые едят орешки',
    'Топик про котиков, которые любят воду',
    'Как выбрать правильную рыбку для аквариума',
    'Случайные приключения домашнего хорька',
    'Животные, которые умеют ждать хозяина',
    'Топ-5 самых умных пород собак',
    'Как животные реагируют на музыку'
  ],
  motivation: [
    'Почему важно ставить маленькие цели',
    'История успеха, которая вдохновит вас',
    'Мотивационные цитаты от известных людей',
    'Как преодолеть прокрастинацию за 5 минут',
    'История о том, как не сдаваться',
    'День: 3 приема, чтобы начать день с энергией',
    'Почему каждый отказ приближает к успеху',
    'История о победе над трудностями',
    'Как поддерживать мотивацию на долгий срок',
    'Утренние ритуалы успешных людей'
  ]
};

// Шаблоны для генерации хуков и сценариев
const hookTemplates = {
  sport: [
    'Демонстрируйте правильную технику упражнения',
    'Покажите модификацию для начинающих',
    'Добавьте динамику смены упражнений',
    'Используйте таймер для отслеживания времени',
    'Включите подходящую энергичную музыку'
  ],
  animals: [
    'Покажите забавное поведение питомца',
    'Запечатлейте реакцию на игрушку',
    'Засняйте момент еды или игрушки',
    'Добавьте милого注释ка (commentary)',
    'Используйте трендовый звук'
  ],
  motivation: [
    'Начните с вдохновляющей цитаты',
    'Покажите прогресс или результат',
    'Используйте быстрый монтаж',
    'Добавьте текст с посылом',
    'Включите motivating музыкальный трек'
  ]
};

const hashtagTemplates = {
  sport: ['fittips', 'workout', 'health', 'gym', 'motivation'],
  animals: ['cute', 'pets', 'animals', 'funny', 'petsofinstagram'],
  motivation: ['success', 'mindset', 'growth', 'inspiration', 'daily']
};

// Функция получения случайной идеи из категории
function getRandomIdea(category) {
  const categoryIdeas = ideas[category];
  if (!categoryIdeas || categoryIdeas.length === 0) return null;
  return categoryIdeas[Math.floor(Math.random() * categoryIdeas.length)];
}

// Функция получения случайной идеи из всех тем
function getRandomIdeaFromAll() {
  const allIdeas = [];
  for (const category of Object.keys(ideas)) {
    allIdeas.push(...ideas[category]);
  }
  if (allIdeas.length === 0) return null;
  return allIdeas[Math.floor(Math.random() * allIdeas.length)];
}

// Функция получения хуков и сценария для категории
function getHooksAndScenario(category) {
  const hooks = hookTemplates[category].map((h, i) => `${i + 1}. ${h}`);
  const scenario = [
    'Шаг 1: Подготовка и планирование контента',
    'Шаг 2: Съемка с использованием хуков',
    'Шаг 3: Монтаж и добавление хэштегов'
  ];
  const hashtags = hashtagTemplates[category];
  return { hooks, scenario, hashtags };
}

// Загрузка пользовательских данных
function loadUsers() {
  try {
    const fs = require('fs');
    const data = fs.readFileSync('users.json', 'utf8');
    return JSON.parse(data);
  } catch (e) {
    // Возвращаем пустой объект, если файл не существует
    return {};
  }
}

// Сохранение пользовательских данных
function saveUsers(users) {
  const fs = require('fs');
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
}

// Получение данных пользователя
function getUserData(userId) {
  const users = loadUsers();
  if (!users[userId]) {
    users[userId] = {
      free_ideas_today: 5,
      is_premium: false,
      premium_expires: null
    };
    saveUsers(users);
  }
  return users[userId];
}

// Функция проверки и сброса лимита идей в новый день
function checkDailyReset(userId) {
  const users = loadUsers();
  const user = users[userId];
  const now = new Date();

  if (user && user.last_reset_date) {
    const lastReset = new Date(user.last_reset_date);
    // Если прошел новый день (после UTC 00:00)
    if (now.getDate() !== lastReset.getDate() || now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
      user.free_ideas_today = 5;
      user.last_reset_date = now.toISOString();
      saveUsers(users);
    }
  } else if (user) {
    // Первый раз — инициализируем датой сегодня
    user.last_reset_date = now.toISOString();
    saveUsers(users);
  }
}

// Обновление данных пользователя
function updateUserData(userId, updates) {
  const users = loadUsers();
  users[userId] = { ...users[userId], ...updates };
  saveUsers(users);
}

// Проверка лимита бесплатных идей
function canGetIdea(userId) {
  const user = getUserData(userId);

  // Если Premium — всегда можно
  if (user.is_premium) {
    return { can: true, remaining: null, isPremium: true };
  }

  // Сбрасываем лимит если новый день
  checkDailyReset(userId);

  const updatedUser = getUserData(userId);

  // Если лимит не исчерпан
  if (updatedUser.free_ideas_today > 0) {
    return { can: true, remaining: updatedUser.free_ideas_today - 1, isPremium: false };
  }

  // Лимит исчерпан
  return { can: false, remaining: 0, isPremium: false };
}

// Инициализация бота
const bot = new Telegraf(process.env.BOT_TOKEN);

// Команда /start
bot.start((ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  // Проверяем статус Premium
  let premiumText = '';
  if (user.is_premium && user.premium_expires) {
    const expiryDate = new Date(user.premium_expires);
    premiumText = `\n🌟 Premium активен до: ${expiryDate.toLocaleDateString('ru-RU')}`;
  }

  return ctx.reply(
    `Добро пожаловать в TikTok Идеи Бота!${premiumText}`,
    {
      reply_markup: {
        resize_keyboard: true,
        inline_keyboard: [
          [{ text: 'Спорт', callback_data: 'sport' }],
          [{ text: 'Животные', callback_data: 'animals' }],
          [{ text: 'Мотивация', callback_data: 'motivation' }]
        ]
      }
    }
  );
});

// Команда /help
bot.help((ctx) => ctx.reply('Доступные команды: /start, /idea, /premium, /status'));

// Команда /idea — получение идеи
bot.command('idea', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  // Проверяем лимит
  const result = canGetIdea(userId);

  if (result.can) {
    const category = Object.keys(ideas)[Math.floor(Math.random() * Object.keys(ideas).length)];
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        // Для Premium добавляем хуки, сценарий и хэштеги
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_idea' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идея', callback_data: 'more_idea' }]]
        };

        ctx.reply(`💡 Случайная идея для TikTok видео:\n${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      // Уменьшаем счетчик бесплатных идей
      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    } else {
      ctx.reply('Идеи временно недоступны.');
    }
  } else {
    // Лимит исчерпан показываем Premium кнопку
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium и получить безлимит идей, а также хуки, сценарий и хэштеги к каждой идее:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Команда /premium — показать описание Premium
bot.command('premium', (ctx) => {
  const premiumText = `
⭐ Premium — безлимит идей

Что получаете:
• Безлимит идей для TikTok видео (каждый день)
• Хуки к каждой идее (5 шаблонов по теме)
• Сценарий из 3 шагов для создания контента
• 5 хэштегов к каждой идее, генерируемых из шаблонов по теме

Цена: 50 Stars за 30 дней

Кнопка "⭐ Premium" также доступна в меню бота.
`;
  ctx.reply(premiumText, {
    reply_markup: {
      inline_keyboard: [[{ text: 'Оплатить 50 Stars', callback_data: 'buy_premium' }]]
    }
  });
});

// Команда /status — показать статус
bot.command('status', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  let statusText;

  if (user.is_premium && user.premium_expires) {
    const expiryDate = new Date(user.premium_expires);
    statusText = `🌟 Premium активен до: ${expiryDate.toLocaleDateString('ru-RU')}`;
  } else {
    const result = canGetIdea(userId);
    statusText = `💡 Бесплатных идей сегодня: ${result.remaining}${result.isPremium ? '' : '\nЛимит: 5 идей в день'}`;
  }

  ctx.reply(statusText);
});

// Обработчик нажатий на кнопки категорий
bot.action('sport', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'sport';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_sport' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_sport' }]]
        };

        ctx.reply(`🏃‍♂️ Идея по Sport:\n${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

bot.action('animals', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'animals';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_animals' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_animals' }]]
        };

        ctx.reply(`🐾 Идея по Животным:\n${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

bot.action('motivation', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'motivation';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_motivation' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_motivation' }]]
        };

        ctx.reply(`💪 Идея по Мотивации:\n${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Обработчик "Ещё идея" для категории sport
bot.action('more_sport', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'sport';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_sport' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_sport' }]]
        };

        ctx.reply(`${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Обработчик "Ещё идея" для категории animals
bot.action('more_animals', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'animals';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_animals' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_animals' }]]
        };

        ctx.reply(`${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Обработчик "Ещё идея" для категории motivation
bot.action('more_motivation', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = 'motivation';
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_motivation' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идею', callback_data: 'more_motivation' }]]
        };

        ctx.reply(`${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Обработчик "Ещё идея" из всех тем
bot.action('more_idea', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  const result = canGetIdea(userId);

  if (result.can) {
    const category = Object.keys(ideas)[Math.floor(Math.random() * Object.keys(ideas).length)];
    const idea = getRandomIdea(category);

    if (idea) {
      let markup;
      if (user.is_premium) {
        const { hooks, scenario, hashtags } = getHooksAndScenario(category);
        const ideaWithHooks = `${idea}\n\n🔥 Хуки:\n${hooks.join('\n')}\n\n📋 Сценарий (3 шага):\n${scenario.join('\n')}\n\n#${hashtags.join('\n#')}`;

        markup = {
          inline_keyboard: [
            [{ text: 'Ещё идея', callback_data: 'more_idea' }],
            [{ text: '⭐ Premium', callback_data: 'premium_info' }]
          ]
        };

        ctx.reply(ideaWithHooks, { reply_markup: markup });
      } else {
        markup = {
          inline_keyboard: [[{ text: 'Ещё идея', callback_data: 'more_idea' }]]
        };

        ctx.reply(`💡 Случайная идея для TikTok видео:\n${idea}\n\nНажмите кнопку ниже для еще одной идеи:`, { reply_markup: markup });
      }

      if (!user.is_premium) {
        updateUserData(userId, { free_ideas_today: user.free_ideas_today - 1 });
      }
    }
  } else {
    ctx.reply(
      `💡 Идеи на сегодня закончились!\n\nУ вас осталось бесплатных идей на сегодня: 0\n\nНажмите кнопку ниже, чтобы оформить Premium:`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '⭐ Premium', callback_data: 'premium_info' }]]
        }
      }
    );
  }
});

// Кнопка Premium info
bot.action('premium_info', (ctx) => {
  ctx.reply(
    `⭐ Premium — безлимит идей\n\nЧто получаете:\n• Безлимит идей для TikTok видео (каждый день)\n• Хуки к каждой идее (5 шаблонов по теме)\n• Сценарий из 3 шагов для создания контента\n• 5 хэштегов к каждой идее, генерируемых из шаблонов по теме\n\nЦена: 50 Stars за 30 дней\n\nНажмите кнопку ниже для оплаты:`,
    {
      reply_markup: {
        inline_keyboard: [[{ text: 'Оплатить 50 Stars', callback_data: 'buy_premium' }]]
      }
    }
  );
});

// Покупка Premium через Telegram Stars
bot.action('buy_premium', (ctx) => {
  ctx.sendInvoice({
    title: 'Premium подписка',
    description: 'Безлимит идей, хуки, сценарий и хэштеги на 30 дней',
    payload: 'premium_30_days',
    provider_token: '',
    currency: 'XTR',
    prices: [{ label: 'Premium на 30 дней', amount: 50 }]
  });
});

// Обработчик pre_checkout_query
bot.on('pre_checkout_query', (ctx) => {
  const pre_checkout_query = ctx.pre_checkout_query;

  // Принимаем платеж
  ctx.answerPreCheckoutQuery(pre_checkout_query.id, true);
});

// Обработчик successful_payment
bot.on('successful_payment', (ctx) => {
  const userId = ctx.from.id.toString();
  const user = getUserData(userId);

  // Включаем Premium на 30 дней
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 30);

  updateUserData(userId, {
    is_premium: true,
    premium_expires: expiryDate.toISOString()
  });

  ctx.reply(
    `🌟 Поздравляем! Premium успешно активирован!\n\n`
    + `Доступ до: ${new Date(expiryDate).toLocaleDateString('ru-RU')}\n\n`
    + `Теперь у вас безлимит идей, хуки, сценарий из 3 шагов и 5 хэштегов к каждой идее!`,
    {
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Получить идею', callback_data: 'more_idea' }]
        ]
      }
    }
  );
});

// Запуск бота
bot.launch()
  .then(() => console.log('Бот запущен!'))
  .catch((err) => console.error('Ошибка запуска бота:', err));
