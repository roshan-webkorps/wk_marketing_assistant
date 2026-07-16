class BedrockClient
  MODEL_ID = ENV.fetch("BEDROCK_MODEL_ID", "anthropic.claude-sonnet-4-6")
  ANTHROPIC_VERSION = "bedrock-2023-05-31"

  def self.call(prompt:, system: nil, max_tokens: 4096)
    client = Aws::BedrockRuntime::Client.new(
      region: ENV.fetch("AWS_REGION", "us-east-1"),
      access_key_id: ENV["AWS_ACCESS_KEY_ID"],
      secret_access_key: ENV["AWS_SECRET_ACCESS_KEY"]
    )

    body = {
      anthropic_version: ANTHROPIC_VERSION,
      max_tokens: max_tokens,
      messages: [ { role: "user", content: prompt } ]
    }
    body[:system] = system if system

    response = client.invoke_model(
      model_id: MODEL_ID,
      content_type: "application/json",
      accept: "application/json",
      body: body.to_json
    )

    parsed = JSON.parse(response.body.read)
    parsed.dig("content", 0, "text")
  end
end
