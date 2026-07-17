class BedrockClient
  MODEL_ID = ENV.fetch("BEDROCK_MODEL_ID", "anthropic.claude-sonnet-4-6")
  ANTHROPIC_VERSION = "bedrock-2023-05-31"

  TimeoutError = Class.new(StandardError)

  def self.call(prompt:, system: nil, max_tokens: 4096)
    attempts = 0
    begin
      attempts += 1
      invoke(prompt: prompt, system: system, max_tokens: max_tokens)
    rescue Seahorse::Client::NetworkingError => e
      if attempts < 2
        Rails.logger.warn("[BedrockClient] Attempt #{attempts} failed (#{e.message}), retrying…")
        retry
      end
      raise TimeoutError, "Bedrock failed after #{attempts} attempt(s): #{e.message}"
    end
  end

  private_class_method def self.invoke(prompt:, system: nil, max_tokens: 4096)
    client = Aws::BedrockRuntime::Client.new(
      region: ENV.fetch("AWS_REGION", "us-east-1"),
      access_key_id: ENV["AWS_ACCESS_KEY_ID"],
      secret_access_key: ENV["AWS_SECRET_ACCESS_KEY"],
      http_read_timeout: 60,
      http_open_timeout: 10,
      retry_mode: "standard",
      max_attempts: 1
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
