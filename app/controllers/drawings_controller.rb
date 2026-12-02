
class DrawingsController < ApplicationController
  before_action :set_page

  def create
    drawing = @page.drawings.new(
      nickname: session[:nickname],
      tool: drawing_params[:tool],
      color: drawing_params[:color],
      stroke_width: drawing_params[:stroke_width],
      data: {
        points: drawing_params[:points]
      }.to_json
    )

    if drawing.save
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

  def set_page
    @board = Board.find(params[:board_id])
    @page = @board.pages.find(params[:page_id])
  end

  def drawing_params
    params.require(:drawing).permit(
      :tool,
      :color,
      :stroke_width,
      points: [:x, :y]
    )
  end
end
