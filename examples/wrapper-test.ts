import 'dotenv/config'
import { createDeepAgent } from 'deepagents'
import { createDeepAgentModel } from '/home/sahon/mcp/proxi/src/wrapper/deepagents'

async function main() {
  // AGENT_MODEL env var set korle oita use korbe, naile 'free' → big-pickle
  const model = createDeepAgentModel(process.env.AGENT_MODEL || 'free')

  const agent = createDeepAgent({
    model,
    systemPrompt: 'You are a helpful assistant. Be concise.',
  })

  const result = await agent.invoke({
    messages: [{ role: 'user', content: 'Say hello in 2 words' }],
  })

  const lastMsg = result.messages[result.messages.length - 1]
  console.log('Agent reply:', lastMsg.content)
}

main().catch(console.error)
