Rails.application.routes.draw do
  mount ActionCable.server => "/cable"
  get "board_nicknames/new"
  get "board_nicknames/create"
  root "boards#index"

  resources :boards, only: [:index, :new, :create, :show] do
  resource :nickname, only: [:new, :create], controller: "board_nicknames"
  resources :pages, only: [:create, :destroy] do
    resources :drawings, only: [:create]
  end
  end
end
