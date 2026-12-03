class PagesController < ApplicationController
  before_action :set_board
  before_action :set_page, only: :destroy

  def create
    next_position = (@board.pages.maximum(:position) || 0) + 1

    @page = @board.pages.new(
      name: "Page #{next_position}",
      position: next_position
    )

    if @page.save
      redirect_to board_path(@board, page_id: @page.id),
                  notice: "Page created successfully."
    else
      redirect_to board_path(@board), alert: @page.errors.full_messages.to_sentence
    end
  end

  def destroy
    if @board.pages.count == 1
      redirect_to board_path(@board), alert: "A board must have at least one page."
      return
    end

    @page.destroy

    redirect_to board_path(@board), notice: "Page deleted successfully."
  end

  private

  def set_board
    @board = Board.find(params[:board_id])
  end

  def set_page
    @page = @board.pages.find(params[:id])
  end
end
