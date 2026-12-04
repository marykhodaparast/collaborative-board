class DrawingsController < ApplicationController
  before_action :require_nickname
  before_action :set_page

  def create
    drawing = @page.drawings.new(
      nickname: session[:nickname],
      tool: drawing_params[:tool],
      color: drawing_params[:color],
      stroke_width: drawing_params[:stroke_width],
      data: {
        points: drawing_params[:points],
        text: drawing_params[:text]
      }.to_json
    )

    if drawing.save
      DrawingsChannel.broadcast_to(
        @page,
        {
          id: drawing.id,
          nickname: drawing.nickname,
          tool: drawing.tool,
          color: drawing.color,
          stroke_width: drawing.stroke_width,
          data: drawing.data
        }
      )

      render json: {
        id: drawing.id,
        message: "Drawing saved successfully."
      }, status: :created
    else
      render json: {
        errors: drawing.errors.full_messages
      }, status: :unprocessable_entity
    end
  end

  private

  def require_nickname
    return if session[:nickname].present?

    render json: {
      error: "Please enter a nickname before drawing."
    }, status: :unauthorized
  end

  def set_page
    @board = Board.find(params[:board_id])
    @page = @board.pages.find(params[:page_id])
  end

  def drawing_params
    params.require(:drawing).permit(
      :tool,
      :color,
      :stroke_width,
      :text,
      points: [:x, :y]
    )
  end
end
