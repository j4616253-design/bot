const {
  Client,
  GatewayIntentBits,
  Partials,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionType
} = require('discord.js');

require('dotenv').config();

const YOUR_ADMIN_ID = '1433073407075024981';
const MAIN_CHANNEL_ID = '1529910322184454296';
const FAQ_CHANNEL_ID = '1517285523042078730';

const ALLOWED_ROLES = ['Admin', 'Lifetime', 'Monthly', 'Free Trial'];

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

const requests = new Map();
const pendingPlatforms = new Map();
let lastRequesterId = null;

// ─══════════════════════════════════════════─
// 🎨 GREEN TEXT PROGRESS BAR — SIMPLE & CLEAN
// ─══════════════════════════════════════════─
const BAR_CONFIG = {
  filled: '🟩',      // Green box = completed
  empty: '⬜',       // White box = remaining
  length: 10,        // How many boxes wide
  showPercent: true
};

function makeBar(percent) {
  const filled = Math.round((percent / 100) * BAR_CONFIG.length);
  const empty = BAR_CONFIG.length - filled;
  
  let bar = BAR_CONFIG.filled.repeat(filled) + BAR_CONFIG.empty.repeat(empty);
  if (BAR_CONFIG.showPercent) bar += `  **${percent}%**`;
  return bar;
}

function makeTaskBreakdown(percent) {
  const tasks = ['Task 1', 'Task 2', 'Task 3', 'Task 4', 'Task 5', 'Task 6', 'Flashcards'];
  const done = Math.round((percent / 100) * tasks.length);
  return tasks.map((task, i) =>
    percent === 100 ? `✅ ${task}` : (i < done ? `🟩 ${task}` : `⬜ ${task}`)
  ).join('\n');
}

function progressEmbed(request, percent) {
  return new EmbedBuilder()
    .setTitle(percent === 100 ? '✅ Request Complete!' : '📊 Progress Update')
    .setColor(percent === 100 ? '#57F287' : '#5865F2')
    .setDescription(
      `**Platform:** ${request.platform}\n` +
      `**Homework Due Date:** ${request.dueDate}\n\n` +
      `${makeBar(percent)}\n\n` +
      `**Task Breakdown**\n${makeTaskBreakdown(percent)}\n\n` +
      '_Progress is manually updated._'
    )
    .setFooter({ text: 'JordanAI' })
    .setTimestamp();
}

// ─── REST OF BOT ───

function hasAccess(member) {
  if (!member) return false;
  if (member.id === YOUR_ADMIN_ID) return true;
  return member?.roles?.cache?.some(role => ALLOWED_ROLES.includes(role.name)) ?? false;
}

client.once('ready', async () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  try {
    const channel = await client.channels.fetch(MAIN_CHANNEL_ID);
    if (!channel?.isTextBased() || !channel.guild) return console.log('⚠️ Channel not found');
    
    const recent = await channel.messages.fetch({ limit: 20 });
    const exists = recent.some(msg => 
      msg.author.id === client.user.id && msg.embeds[0]?.title === '✨ Welcome to JordanAI'
    );
    if (exists) return console.log('ℹ️ Panel exists');

    const panel = new EmbedBuilder()
      .setTitle('✨ Welcome to JordanAI')
      .setColor('#5865F2')
      .setDescription(
        `**Your gateway to personalised AI tutoring assistance.**\n` +
        `**Our verified helpers are available to support you.**\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📚 **Platforms**\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📐 Sparx Maths    📖 Sparx Reader\n` +
        `🔬 Sparx Science  🧠 Seneca\n` +
        `🎓 Educake        📊 Century Tech\n` +
        `🧪 Tassomai       🪨 Bedrock\n` +
        `🔬 Dr Frost       🎸 Times Table Rockstars\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `⚠️ Enable DMs in Privacy & Safety to receive updates!\n` +
        `Press below to get started 🚀`
      )
      .setFooter({ text: 'JordanAI' });

    await channel.send({
      embeds: [panel],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('start_sparx')
            .setLabel('Sparx Maths')
            .setStyle(ButtonStyle.Primary)
        ),
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('start_reader')
            .setLabel('Sparx Reader')
            .setStyle(ButtonStyle.Secondary)
        )
      ]
    });
  } catch (err) {
    console.error('❌ Error setting up panel:', err);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton() && !interaction.isModalSubmit()) return;

  // Handle Button Clicks
  if (interaction.isButton()) {
    if (!hasAccess(interaction.member)) {
      return interaction.reply({ content: '🔒 You do not have access to this feature.', ephemeral: true });
    }

    const platform = interaction.customId.replace('start_', '');
    
    // Create Modal for Input
    const modal = new ModalBuilder()
      .setCustomId(`modal_${platform}`)
      .setTitle(`Enter Details for ${platform.charAt(0).toUpperCase() + platform.slice(1)}`);

    const taskInput = new TextInputBuilder()
      .setCustomId('task_input')
      .setLabel('Paste your homework question or link here:')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    const dueDateInput = new TextInputBuilder()
      .setCustomId('due_date_input')
      .setLabel('Due Date (e.g., 2026-11-30):')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(taskInput),
      new ActionRowBuilder().addComponents(dueDateInput)
    );

    await interaction.showModal(modal);
  }

  // Handle Modal Submission
  if (interaction.isModalSubmit()) {
    if (!hasAccess(interaction.member)) {
      return interaction.reply({ content: '🔒 You do not have access.', ephemeral: true });
    }

    const platform = interaction.customId.replace('modal_', '');
    const task = interaction.fields.getTextInputValue('task_input');
    const dueDate = interaction.fields.getTextInputValue('due_date_input') || 'Not set';

    // Store request
    const requestId = `req_${interaction.user.id}_${Date.now()}`;
    requests.set(requestId, {
      id: requestId,
      userId: interaction.user.id,
      platform: platform,
      task: task,
      dueDate: dueDate,
      progress: 0
    });

    // Send initial progress message
    const progressMsg = await interaction.channel.send({
      embeds: [progressEmbed(requests.get(requestId), 0)],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`update_${requestId}`)
            .setLabel('Update Progress')
            .setStyle(ButtonStyle.Success)
        )
      ]
    });

    // Simulate AI Processing (Mock)
    simulateAIProcessing(requestId, progressMsg);

    await interaction.reply({ content: '✅ Request received! Check the channel for progress.', ephemeral: true });
  }

  // Handle Progress Button Updates
  if (interaction.isButton() && interaction.customId.startsWith('update_')) {
    const requestId = interaction.customId.replace('update_', '');
    const request = requests.get(requestId);
    
    if (!request) return interaction.reply({ content: '❌ Request not found.', ephemeral: true });

    if (request.progress < 100) {
      request.progress += 20; // Increment by 20%
      if (request.progress > 100) request.progress = 100;
      
      // Update the embed
      const newEmbed = progressEmbed(request, request.progress);
      await interaction.message.edit({ embeds: [newEmbed] });
      
      if (request.progress === 100) {
        // Remove button when complete
        await interaction.message.edit({ components: [] });
        await interaction.reply({ content: '✅ Homework completed!', ephemeral: true });
      } else {
        await interaction.reply({ content: '📊 Progress updated!', ephemeral: true });
      }
    } else {
      await interaction.reply({ content: '✅ Already complete!', ephemeral: true });
    }
  }
});

// Mock AI Processing Function
function simulateAIProcessing(requestId, message) {
  const request = requests.get(requestId);
  if (!request) return;

  // Simulate steps taking time
  const steps = [20, 40, 60, 80, 100];
  let currentStep = 0;

  const interval = setInterval(() => {
    if (currentStep >= steps.length) {
      clearInterval(interval);
      return;
    }

    request.progress = steps[currentStep];
    currentStep++;

    // Update the message embed
    const newEmbed = progressEmbed(request, request.progress);
    message.edit({ embeds: [newEmbed] });
  }, 2000); // Update every 2 seconds
}

client.login(process.env.TOKEN);
