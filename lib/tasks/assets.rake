namespace :javascript do
  desc "Build JS bundle via esbuild"
  task :build do
    system("npm run build", exception: true)
  end
end

namespace :css do
  desc "Build CSS via Tailwind CLI"
  task :build do
    system("npm run build:css", exception: true)
  end
end

# Hook both builds into assets:precompile so
# `rails assets:precompile && rails server` picks up fresh JS + CSS.
Rake::Task["assets:precompile"].enhance(["javascript:build", "css:build"])
