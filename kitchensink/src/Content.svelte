<script>
  /** Kitchen sink: collapsibles, a side menu, breadcrumbs, tables, inline markdown, a resizable panel, canvases, and the scroll helpers last (faded edges, back to the top, more below). */
  import Section from './Section.svelte'
  import Demo from './Demo.svelte'
  import Collapsible from '@xerios/design-system/components/Collapsible.svelte'
  import CollapsibleAdvanced from '@xerios/design-system/components/CollapsibleAdvanced.svelte'
  import Icon from '@xerios/design-system/components/Icon.svelte'
  import Md from '@xerios/design-system/components/Md.svelte'
  import Splitter from '@xerios/design-system/components/Splitter.svelte'
  import SideMenu from '@xerios/design-system/components/side-menu/index.js'
  import Breadcrumbs from '@xerios/design-system/components/Breadcrumbs.svelte'
  import Button from '@xerios/design-system/components/Button.svelte'
  import Table from '@xerios/design-system/components/Table.svelte'
  import Metadata from '@xerios/design-system/components/metadata/index.js'
  import ActionCard from '@xerios/design-system/components/action-card/index.js'
  import TextArea from '@xerios/design-system/components/inputs/TextArea.svelte'
  import Case from './Case.svelte'
  import ScrollMore from '@xerios/design-system/components/scroll/ScrollMore.svelte'
  import ScrollToTop from '@xerios/design-system/components/scroll/ScrollToTop.svelte'
  import Canvas from '@xerios/design-system/components/Canvas.svelte'
  import { theme } from './theme.svelte.js'
  import { scrollFade } from '@xerios/design-system/lib/scroll-fade.js'

  // Filler for the scroll areas: enough lines to run a few screenfuls.
  const lines = Array.from({ length: 24 }, (_, i) => `Line ${i + 1}: a row of content to scroll through.`)

  const PEOPLE = [
    { id: 1, name: 'Ada Lovelace', team: 'Engines', commits: 128, joined: '2025-03-02' },
    { id: 2, name: 'Grace Hopper', team: 'Compilers', commits: 342, joined: '2024-11-20' },
    { id: 3, name: 'Alan Turing', team: 'Engines', commits: 87, joined: '2026-01-15' },
    { id: 4, name: 'Katherine Johnson', team: 'Orbits', commits: 210, joined: '2025-07-30' },
    { id: 5, name: 'Edsger Dijkstra', team: 'Compilers', commits: 19, joined: '2026-06-01' },
  ]
  /** @typedef {(typeof PEOPLE)[number]} Person */
  const COLUMNS = [
    { key: 'name', label: 'Name', header: true, sortValue: (/** @type {Person} */ p) => p.name, value: (/** @type {Person} */ p) => p.name },
    { key: 'team', label: 'Team', sortValue: (/** @type {Person} */ p) => p.team, value: (/** @type {Person} */ p) => p.team },
    { key: 'commits', label: 'Commits', num: true, sortValue: (/** @type {Person} */ p) => p.commits, value: (/** @type {Person} */ p) => p.commits },
    { key: 'joined', label: 'Joined', num: true, sortValue: (/** @type {Person} */ p) => p.joined, value: (/** @type {Person} */ p) => p.joined },
  ]
  const GROUPS = [...new Set(PEOPLE.map((p) => p.team))].map((team) => ({
    key: team,
    label: team,
    rows: PEOPLE.filter((p) => p.team === team),
    info: `Everyone on the ${team} team.`,
  }))
  let sort = $state(/** @type {{ key: string, dir: number } | null} */ ({ key: 'commits', dir: -1 }))
  let widths = $state(/** @type {Record<string, number>} */ ({}))
  let open = $state(true)
  let width = $state(260)
  let picked = $state('starred')
  let done = $state(false)
  let labels = $state([
    { name: 'Design', tone: 'info' },
    { name: 'Core experience', tone: 'warning' },
  ])
  let displaysOpen = $state(false)

  // ActionCard: Polish waits a moment and tidies the draft; Regenerate fails, to show the error bubble.
  let draft = $state('thanks for the quick turnaround, the new layout works great on mobile. could we get the dark theme in before friday?')
  let editing = $state(false)
  const wait = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms))
  async function polish() {
    await wait(1200)
    draft = 'Thanks for the quick turnaround: the new layout works well on mobile. Could the dark theme land before Friday?'
  }
  async function regenerate() {
    await wait(900)
    throw new Error('The service is busy. Try again in a minute.')
  }
  const SNIPPET = 'pnpm add @xerios/design-system'
  const NOTES =
    'The release adds a date range picker, a copyable code block and quieter hover states across the menus. Two fixes land with it: selects no longer jump when they open near the bottom of the window, and tooltips close when the page scrolls.'

  // Canvas: the drawings read their colour from the canvas's CSS `color` (var(--accent)), so they follow the theme; the
  // still ones read theme.value as well, so switching it redraws them.
  /** @typedef {{ width: number, height: number, time: number, canvas: HTMLCanvasElement }} Frame */
  let waving = $state(true)
  /** @param {CanvasRenderingContext2D} ctx @param {Frame} f */
  function wave(ctx, { width, height, time, canvas }) {
    ctx.strokeStyle = getComputedStyle(canvas).color
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let x = 0; x <= width; x += 2) ctx.lineTo(x, height / 2 + Math.sin(x / 32 + time / 500) * Math.sin(time / 1700) * height * 0.4)
    ctx.stroke()
  }
  const randomBars = () => Array.from({ length: 12 }, () => 0.15 + Math.random() * 0.85)
  let bars = $state(randomBars())
  /** @param {CanvasRenderingContext2D} ctx @param {Frame} f */
  function drawBars(ctx, { width, height, canvas }) {
    void theme.value
    ctx.fillStyle = getComputedStyle(canvas).color
    const gap = 4
    const w = (width - gap * (bars.length - 1)) / bars.length
    bars.forEach((v, i) => {
      ctx.beginPath()
      ctx.roundRect(i * (w + gap), height * (1 - v), w, height * v, 2)
      ctx.fill()
    })
  }
  /** @type {Canvas | undefined} */
  let intro = $state()
  /** @param {CanvasRenderingContext2D} ctx @param {Frame} f */
  function ring(ctx, { width, height, time, canvas }) {
    void theme.value
    const eased = 1 - (1 - Math.min(1, time / 1000)) ** 3
    ctx.strokeStyle = getComputedStyle(canvas).color
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(width / 2, height / 2, Math.min(width, height) / 2 - 4, -Math.PI / 2, -Math.PI / 2 + eased * Math.PI * 1.6)
    ctx.stroke()
  }
  const PATH = [
    { label: 'Workspace', icon: 'monitor', href: '#content' },
    { label: 'Projects', href: '#content' },
    { label: 'Atlas', href: '#content' },
    { label: 'Releases', href: '#content' },
    { label: 'Spring release', href: '#content' },
    { label: 'Release notes for the spring release, second draft' },
  ]
  let level = $state('Display')
  const LINES = Array.from({ length: 24 }, (_, i) => `Line ${i + 1}: scroll to see the edges fade while there is more.`)
</script>

<Section id="content" title="Content" intro="Containers and data: sections that fold, tables that sort and group, panels that resize.">
  <Demo label="Table" description="Sortable columns, groups, a row menu (right-click a row) and resizable columns." wide>
    <Case label="Groups, sorting and a row menu">
      <div class="full">
        <Table
          label="People"
          columns={COLUMNS}
          groups={GROUPS}
          key={(/** @type {Person} */ p) => p.id}
          bind:sort
          rowLabel={(/** @type {Person} */ p) => p.name}
          rowMenu={(/** @type {Person} */ p) => [{ label: `Message ${p.name.split(' ')[0]}` }, { separator: true }, { label: 'Remove', danger: true }]}
        />
      </div>
    </Case>
    <Case label="Resizable columns: drag an edge (from any row), or focus it and use ←/→; a double-click resets it. Commits is fixed: it moves">
      <div class="full">
        <Table
          label="People by name"
          columns={COLUMNS.map((c) => (c.key === 'commits' ? { ...c, fixed: true } : c))}
          rows={PEOPLE}
          key={(/** @type {Person} */ p) => p.id}
          resizable
          bind:widths
          rowLabel={(/** @type {Person} */ p) => p.name}
          rowMenu={(/** @type {Person} */ p) => [{ label: `Message ${p.name.split(' ')[0]}` }]}
        />
      </div>
    </Case>
  </Demo>
  <Demo label="Collapsible" description="Bindable, with a count and an ⓘ.">
    <div class="full">
      <Collapsible title="Requirements" count={3} info="What has to be true before it ships." bind:open>
        <p class="small">Tests pass, the docs say what changed, and someone else has read it.</p>
      </Collapsible>
      <Collapsible title="Closed to start" open={false}><p class="small">Opened.</p></Collapsible>
    </div>
  </Demo>
  <Demo label="Collapsible card" description="Default, active, empty, locked and working.">
    <div class="full stack">
      <CollapsibleAdvanced title="Build">
        {#snippet lead()}<Icon name="check" size="sm" />{/snippet}
        {#snippet end()}<span class="small muted">1m 12s</span>{/snippet}
        <p class="small">Compiled 1,024 modules.</p>
      </CollapsibleAdvanced>
      <CollapsibleAdvanced title="Deploy" variant="active" loading open={false}>
        {#snippet meta()}uploading{/snippet}
      </CollapsibleAdvanced>
      <CollapsibleAdvanced title="Smoke tests" variant="empty" expandable={false} />
    </div>
  </Demo>
  <Demo label="Action card" description="Actions in the corner of their content." span={2}>
    <Case label="With a title: edit, polish (async) and copy">
      <div class="full">
        <ActionCard title="Reply draft" icon="chatsCircle" copy={() => draft}>
          {#snippet actions()}
            <ActionCard.Action icon="pencil" label={editing ? 'Done editing' : 'Edit'} onclick={() => (editing = !editing)} />
            <ActionCard.Action icon="sparkle" label="Polish" onclick={polish} />
          {/snippet}
          {#if editing}
            <TextArea label="Reply draft" hideLabel bind:value={draft} />
          {:else}
            <p>{draft}</p>
          {/if}
        </ActionCard>
      </div>
    </Case>
    <Case label="No title: the text wraps around the actions; one fails">
      <div class="full">
        <ActionCard copy={NOTES}>
          {#snippet actions()}
            <ActionCard.Action icon="refresh" label="Regenerate" onclick={regenerate} />
          {/snippet}
          <p>{NOTES}</p>
        </ActionCard>
      </div>
    </Case>
    <Case label="At the bottom, labels while they fit: drag the corner to narrow it">
      <div class="full resizable">
        <ActionCard placement="bottom" copy={() => draft}>
          {#snippet actions()}
            <ActionCard.Action icon="pencil" label="Edit" onclick={() => (editing = !editing)} />
            <ActionCard.Action icon="sparkle" label="Polish" pendingLabel="Polishing…" onclick={polish} />
            <ActionCard.Action icon="refresh" label="Regenerate" onclick={regenerate} />
          {/snippet}
          <p>{draft}</p>
        </ActionCard>
      </div>
    </Case>
    <Case label="At the top with a title, labels while they fit; at the bottom, at the end">
      <div class="full resizable stack">
        <ActionCard title="Weekly summary" icon="document" labels="fit" copy={NOTES}>
          {#snippet actions()}
            <ActionCard.Action icon="sparkle" label="Polish" onclick={polish} />
          {/snippet}
          <p>{NOTES}</p>
        </ActionCard>
        <ActionCard placement="bottom" align="end" labels="shown" copy={NOTES}>
          <p>{NOTES}</p>
        </ActionCard>
      </div>
    </Case>
    <Case label="Inline: one line, the actions at its end; with labels; with a title">
      <div class="full resizable stack">
        <ActionCard inline copy={SNIPPET}>
          <code>{SNIPPET}</code>
        </ActionCard>
        <ActionCard inline labels="fit" copy={SNIPPET}>
          <code>{SNIPPET}</code>
        </ActionCard>
        <ActionCard inline title="Install" icon="code" copy={SNIPPET}>
          <code>{SNIPPET}</code>
        </ActionCard>
      </div>
    </Case>
    <Case label="Shown on hover or focus (always on touch screens)">
      <div class="full">
        <ActionCard reveal="hover" title="Install" icon="code" copy={SNIPPET}>
          <code>{SNIPPET}</code>
        </ActionCard>
      </div>
    </Case>
  </Demo>
  <Demo label="Side menu" description="A header with a main action, a count, folding groups and rows, nested rows with and without icons, a footer.">
    <div class="side-menu-stage">
      <SideMenu label="Example menu">
        {#snippet header()}<span class="brand"><Icon name="monitor" size="lg" />Workspace</span>{/snippet}
        {#snippet actions()}
          <Button iconOnly icon="search" label="Search" />
          <Button iconOnly icon="plus" label="New item" />
        {/snippet}
        <SideMenu.Group>
          <SideMenu.Item icon="history" label="Recent" count={3} current={picked === 'recent'} onclick={() => (picked = 'recent')} />
          <SideMenu.Item icon="star" label="Starred" current={picked === 'starred'} onclick={() => (picked = 'starred')} />
        </SideMenu.Group>
        <SideMenu.Group title="Workspace">
          <SideMenu.Item icon="calendar" label="Calendar" current={picked === 'calendar'} onclick={() => (picked = 'calendar')} />
          <SideMenu.Item icon="monitor" label="Displays" bind:open={displaysOpen}>
            <SideMenu.Item label="Main" current={picked === 'main'} onclick={() => (picked = 'main')} />
            <SideMenu.Item label="Side" current={picked === 'side'} onclick={() => (picked = 'side')} />
          </SideMenu.Item>
          <SideMenu.Item icon="gear" label="Settings" open>
            <SideMenu.Item icon="keyboard" label="Shortcuts" current={picked === 'keys'} onclick={() => (picked = 'keys')} />
            <SideMenu.Item icon="eye" label="Appearance" current={picked === 'look'} onclick={() => (picked = 'look')}>
              <SideMenu.Item label="Light" />
              <SideMenu.Item label="Dark" />
            </SideMenu.Item>
          </SideMenu.Item>
        </SideMenu.Group>
        <SideMenu.Group title="Folded" open={false}>
          <SideMenu.Item icon="star" label="Hidden until opened" />
        </SideMenu.Group>
        {#snippet footer()}<Button small icon="keyboard">Shortcuts</Button>{/snippet}
      </SideMenu>
    </div>
  </Demo>
  <Demo label="Breadcrumbs">
    <Case label="Links, an icon on the first level, the current page last">
      <Breadcrumbs items={PATH.slice(0, 3).concat({ label: 'Settings' })} />
    </Case>
    <Case label="A long path: the middle folds behind …, which shows it in place; long labels are cut short">
      <Breadcrumbs items={PATH} max={3} />
    </Case>
    <Case label="Buttons instead of links, and a trail that stops at the parent (current={false})">
      <Breadcrumbs
        current={false}
        items={['Settings', 'Appearance', 'Display'].map((label) => ({ label, onclick: () => (level = label) }))}
      />
      <p class="small muted">Picked: {level}</p>
    </Case>
  </Demo>
  <Demo label="Splitter" description="Drag it or use the arrow keys; a double-click resets it." wide>
    <div class="split">
      <div class="pane">Main</div>
      <Splitter value={width} min={160} max={480} defaultValue={260} side="end" oninput={(w) => (width = w)} />
      <div class="pane side" style:width="{width}px">Panel, {width}px</div>
    </div>
  </Demo>
  <Demo label="Metadata" span={2}>
    <Case label="Chip buttons as values, a label that adds one (Labels), a description under it">
      <div class="full">
        <Metadata>
          <Metadata.Row label="Properties">
            <button type="button" class="chip-btn" onclick={() => (done = !done)}>
              <Icon name={done ? 'checkCircle' : 'circleDashed'} />{done ? 'Done' : 'Planned'}
            </button>
            <button type="button" class="chip-btn"><Icon name="caretUp" />High</button>
            <button type="button" class="chip-btn"><Icon name="monitor" />Web app</button>
          </Metadata.Row>
          <Metadata.Row
            label="Labels"
            labelTip="Add a label"
            onlabelclick={() => labels.push({ name: `Label ${labels.length + 1}`, tone: 'success' })}
          >
            {#each labels as l (l.name)}
              <button type="button" class="chip-btn outlined"><span class="label-dot" style:--dot={`var(--${l.tone})`}></span>{l.name}</button>
            {/each}
          </Metadata.Row>
          <Metadata.Row label="Resources">
            <a class="chip-btn" href="#content"><Icon name="link" />Design explorations</a>
            <a class="chip-btn" href="#content"><Icon name="external" />Friction log</a>
          </Metadata.Row>
        </Metadata>
        <div class="prose described">
          <p>Refreshes the busiest views so they load faster and read more clearly, in line with the current design system.</p>
          <ul>
            <li>Lay out the home screen for a faster first load</li>
            <li>Fewer status states, with a clearer order</li>
          </ul>
        </div>
      </div>
    </Case>
    <Case label="Narrow: values wrap beside their label">
      <div class="narrow">
        <Metadata>
          <Metadata.Row label="Properties">
            <span class="label-chip"><Icon name="circleDashed" size="sm" />Planned</span>
            <span class="label-chip"><Icon name="caretUp" size="sm" />High</span>
            <span class="label-chip"><Icon name="monitor" size="sm" />Web app</span>
            <span class="label-chip"><Icon name="calendar" size="sm" />Next cycle</span>
          </Metadata.Row>
          <Metadata.Row label="Owner"><span class="label-chip">Platform team</span></Metadata.Row>
        </Metadata>
      </div>
    </Case>
  </Demo>
  <Demo label="Inline markdown" description={'Rendered without {@html}.'}>
    <p><Md text={'**Bold**, *italic*, `code`, and [a link](https://example.com) or a bare https://example.com.'} /></p>
  </Demo>
  <Demo label="Canvas" span={2}>
    <Case label="Animated, paused off screen; running holds the frame">
      <div class="sketch"><Canvas draw={wave} running={waving} /></div>
      <Button onclick={() => (waving = !waving)}>{waving ? 'Pause' : 'Play'}</Button>
    </Case>
    <Case label="Static: redrawn when the $state its draw reads changes">
      <div class="sketch"><Canvas animate={false} draw={drawBars} label="Twelve random values, as bars" /></div>
      <Button onclick={() => (bars = randomBars())}>Shuffle</Button>
    </Case>
    <Case label="An intro that settles after a second; restart() plays it again">
      <div class="sketch"><Canvas bind:this={intro} duration={1000} draw={ring} /></div>
      <Button onclick={() => intro?.restart()}>Replay</Button>
    </Case>
  </Demo>
  <Demo label="Scroll fade" description="The edges fade where there is more to scroll.">
    <ul class="scroll full" {@attach scrollFade({ size: 24 })}>
      {#each LINES as line (line)}<li class="small">{line}</li>{/each}
    </ul>
  </Demo>
  <Demo label="ScrollToTop" description="A way back to the top once a screenful down.">
    <Case label="Appears a screenful down">
      <div class="scroller">
        {#each lines as line}<p>{line}</p>{/each}
        <ScrollToTop />
      </div>
    </Case>
  </Demo>
  <Demo label="ScrollMore" description="Says there is more below, and goes there.">
    <Case label="Minimal: until you scroll">
      <div class="scroller">
        {#each lines as line}<p>{line}</p>{/each}
        <ScrollMore />
      </div>
    </Case>
    <Case label="With text, whenever more is below; goes to the end">
      <div class="scroller">
        {#each lines as line}<p>{line}</p>{/each}
        <ScrollMore showLabel label="Jump to latest" until="end" toEnd />
      </div>
    </Case>
  </Demo>
</Section>

<style>
  .scroller {
    width: 100%;
    height: 180px;
    overflow: auto;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--line);
    border-radius: var(--r);
  }
  .scroller p {
    margin: 0 0 var(--space-2);
  }
  .side-menu-stage {
    width: 100%;
    max-width: 280px;
    height: 460px;
    border: 1px solid var(--line);
    border-radius: var(--r);
    background: var(--bg);
    overflow: clip;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--gap);
    min-height: 32px;
    padding-inline: var(--bleed);
    margin-inline-start: calc(var(--bleed) * -1);
    color: var(--fg);
    font: var(--w-semibold) 14px var(--font-display);
  }
  .brand > :global(.icon) {
    color: var(--muted);
  }
  .full {
    width: 100%;
    min-width: 0;
  }
  /* Drag its corner to see the actions drop to icons. */
  .resizable {
    min-width: 160px;
    max-width: 100%;
    padding-bottom: var(--space-2);
    overflow: auto;
    resize: horizontal;
  }
  .described {
    margin-top: var(--space-8);
  }
  .sketch {
    flex: 1 0 100%;
    height: 96px;
    color: var(--accent);
  }
  .narrow {
    width: 100%;
    max-width: 280px;
  }
  .stack {
    display: grid;
    gap: var(--space-2);
  }
  .split {
    display: flex;
    width: 100%;
    height: 120px;
    border: 1px solid var(--line);
    border-radius: var(--r);
    overflow: clip;
  }
  .pane {
    flex: 1;
    display: grid;
    place-items: center;
    min-width: 0;
    color: var(--muted);
  }
  .side {
    flex: none;
    background: var(--fill-1);
  }
  .scroll {
    max-height: 140px;
    overflow-y: auto;
    padding: var(--space-2);
    border: 1px solid var(--line);
    border-radius: var(--r);
  }
</style>
