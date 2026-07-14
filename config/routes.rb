Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  # Auth
  post   "/login",  to: "sessions#create"
  delete "/logout", to: "sessions#destroy"

  # Current user
  get "/me", to: "me#show"

  # React SPA catch-all — must be last
  get "*path", to: "pages#index", constraints: ->(req) { !req.xhr? && req.format.html? }
  root to: "pages#index"
end
